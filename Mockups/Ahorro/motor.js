var AhorroMotor = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// src/lib/split.js
	/**
	* Reparte `total` (entero >= 0) según `weights` (enteros >= 0) con el método del
	* MAYOR RESTO: cada parte se redondea hacia abajo y las unidades que faltan se
	* dan a quienes perdieron la fracción más grande. La suma es SIEMPRE exactamente
	* `total` (el típico fallo de "19+21+19+19+24 = 102 %" no puede ocurrir).
	* Empates: gana el peso mayor y, si persiste, el índice menor (determinista).
	*/
	function splitByWeights(total, weights) {
		if (!Number.isSafeInteger(total) || total < 0) throw new RangeError("total debe ser un entero seguro >= 0");
		if (!Array.isArray(weights) || weights.length === 0) throw new RangeError("weights debe ser un array no vacío");
		if (weights.some((w) => !Number.isSafeInteger(w) || w < 0)) throw new RangeError("los pesos deben ser enteros seguros >= 0");
		const sum = weights.reduce((a, b) => a + b, 0);
		if (sum <= 0) throw new RangeError("la suma de pesos debe ser > 0");
		const parts = weights.map((w, index) => {
			const product = total * w;
			if (!Number.isSafeInteger(product)) throw new RangeError("desbordamiento en el reparto");
			const remainder = product % sum;
			return {
				index,
				weight: w,
				base: (product - remainder) / sum,
				remainder
			};
		});
		let missing = total - parts.reduce((a, p) => a + p.base, 0);
		const order = [...parts].sort((x, y) => y.remainder - x.remainder || y.weight - x.weight || x.index - y.index);
		for (const p of order) {
			if (missing <= 0) break;
			p.base += 1;
			missing -= 1;
		}
		return parts.map((p) => p.base);
	}
	// src/lib/rules.js
	/**
	* Reglas de reparto configurables (porcentajes ENTEROS que suman 100).
	* El motor (allocate.js) no tiene números mágicos: recibe estas reglas, así que
	* añadir un preset nuevo es añadir una línea aquí.
	*/
	const RULE_KEYS = Object.freeze([
		"needs",
		"savings",
		"wants"
	]);
	const CUSTOM_PRESET = "custom";
	/** Presets: orientativos, siempre editables. Se muestran como necesidades/ocio/ahorro. */
	const PRESETS = Object.freeze([
		{
			id: "balanced",
			name: "Equilibrado",
			hint: "La regla 50/30/20 clásica.",
			rules: Object.freeze({
				needs: 50,
				savings: 20,
				wants: 30
			})
		},
		{
			id: "tight",
			name: "Vivienda cara",
			hint: "Más peso a lo básico; el ahorro se mantiene.",
			rules: Object.freeze({
				needs: 60,
				savings: 20,
				wants: 20
			})
		},
		{
			id: "saver",
			name: "Ahorrador",
			hint: "Prioriza el ahorro recortando el ocio.",
			rules: Object.freeze({
				needs: 50,
				savings: 30,
				wants: 20
			})
		}
	]);
	const DEFAULT_PRESET = PRESETS[0].id;
	const DEFAULT_RULES = PRESETS[0].rules;
	/** ¿Son tres enteros 0..100 que suman exactamente 100? */
	function isValidRules(rules) {
		if (rules === null || typeof rules !== "object") return false;
		let sum = 0;
		for (const key of RULE_KEYS) {
			const v = rules[key];
			if (!Number.isInteger(v) || v < 0 || v > 100) return false;
			sum += v;
		}
		return sum === 100;
	}
	/** Reglas efectivas de un preset (o las personalizadas, si son válidas). Nunca devuelve algo inválido. */
	function rulesFor(presetId, custom) {
		if (presetId === "custom") return isValidRules(custom) ? { ...custom } : { ...DEFAULT_RULES };
		const preset = PRESETS.find((p) => p.id === presetId);
		return { ...preset ? preset.rules : DEFAULT_RULES };
	}
	/**
	* Sliders ENLAZADOS: al mover uno a `value`, los otros dos se reparten lo que queda
	* en proporción a lo que tenían (mayor resto => siempre suman 100 exactos).
	* Si los otros dos estaban a 0, se reparte a partes iguales.
	*/
	function adjustRules(rules, key, value) {
		if (!RULE_KEYS.includes(key)) throw new RangeError(`regla desconocida: ${key}`);
		const rounded = Math.round(Number(value));
		if (!Number.isFinite(rounded)) return { ...rules };
		const v = Math.min(100, Math.max(0, rounded));
		const [a, b] = RULE_KEYS.filter((k) => k !== key);
		const weights = [rules[a], rules[b]].map((w) => Number.isInteger(w) && w > 0 ? w : 0);
		const [pa, pb] = splitByWeights(100 - v, weights.some((w) => w > 0) ? weights : [1, 1]);
		return {
			...rules,
			[key]: v,
			[a]: pa,
			[b]: pb
		};
	}
	// src/lib/allocate.js
	/**
	* Motor de reparto. Todo son ENTEROS en unidades mínimas (ver money.js).
	*
	* Método (regla configurable, por defecto 50/30/20, con los gastos seguros primero):
	*   1. Lo SEGURO se aparta PRIMERO y entero: alquiler + gastos fijos. No se negocia.
	*   2. Lo que queda se reparte por prioridad:
	*        a) Necesidades (comida, transporte, facturas...): objetivo = % de necesidades
	*           menos lo seguro (que ya cuenta como necesidad), con un mínimo del 15 %
	*           del dinero para que nunca quede en cero.
	*        b) Ahorro: objetivo = % de ahorro.
	*        c) Ocio: objetivo = % de ocio.
	*      Si lo seguro es alto y no llega para todo, se recorta primero el OCIO y luego
	*      el ahorro; las necesidades se protegen antes que ambos.
	*   3. Cualquier céntimo sobrante por redondeo va al ahorro, así la suma SIEMPRE
	*      coincide exactamente con el dinero de partida.
	*/
	const BPS = 1e4;
	const PERCENT_TO_BPS = 100;
	/** Mínimo del dinero para necesidades que no son gastos seguros (15 %). */
	const MIN_ESSENTIALS_BPS = 1500;
	/** Meses de gastos básicos que se pueden elegir como objetivo del fondo de emergencia. */
	const EMERGENCY_MONTHS = Object.freeze([
		3,
		6,
		9
	]);
	/** Reparto interno del ahorro (pesos en bps): mientras se construye el fondo / cuando ya está completo. */
	const SAVINGS_SPLIT = Object.freeze({
		building: [{
			id: "emergency",
			weight: 7e3
		}, {
			id: "goals",
			weight: 3e3
		}],
		complete: [{
			id: "emergency",
			weight: 0
		}, {
			id: "goals",
			weight: 1e4
		}]
	});
	/** Reparto interno de las necesidades que no son gastos seguros (pesos en bps). */
	const ESSENTIALS_SPLIT = Object.freeze([
		{
			id: "food",
			weight: 4500
		},
		{
			id: "transport",
			weight: 2e3
		},
		{
			id: "utilities",
			weight: 2e3
		},
		{
			id: "health",
			weight: 1500
		}
	]);
	/** total * bps / 10 000, redondeado al entero más cercano (todo con enteros seguros). */
	function shareOf(total, bps) {
		return Math.round(total * bps / BPS);
	}
	/** Techo de la división entera, exacto (sin depender de floats). */
	function ceilDiv(a, b) {
		const rest = a % b;
		return (a - rest) / b + (rest > 0 ? 1 : 0);
	}
	const invalid = (reason) => ({
		status: "invalid",
		reason
	});
	const isMinor = (n) => Number.isSafeInteger(n) && n >= 0;
	/**
	* @param {object} input
	* @param {number} input.income  dinero del mes (entero > 0, unidades mínimas)
	* @param {number} input.rent    alquiler (entero >= 0)
	* @param {{id:string,name:string,amount:number}[]} [input.fixed]  otros gastos fijos
	* @param {{needs:number,savings:number,wants:number}} [input.rules]  porcentajes que suman 100
	* @param {{months?:number,saved?:number}} [input.emergency]  objetivo y ahorro actual del fondo
	*/
	function computePlan({ income, rent, fixed = [], rules = DEFAULT_RULES, emergency = {} }) {
		if (!Number.isSafeInteger(income) || income <= 0) return invalid("income");
		if (!isMinor(rent)) return invalid("rent");
		if (!Array.isArray(fixed) || fixed.some((f) => f === null || typeof f !== "object" || !isMinor(f.amount))) return invalid("fixed");
		if (!isValidRules(rules)) return invalid("rules");
		const months = EMERGENCY_MONTHS.includes(emergency.months) ? emergency.months : 3;
		const saved = emergency.saved ?? 0;
		if (!isMinor(saved)) return invalid("emergency");
		const fixedTotal = fixed.reduce((sum, f) => sum + f.amount, 0);
		const committed = rent + fixedTotal;
		if (!Number.isSafeInteger(committed)) return invalid("fixed");
		if (committed > income) return {
			status: "deficit",
			income,
			rent,
			fixedTotal,
			committed,
			shortfall: committed - income
		};
		const remaining = income - committed;
		let left = remaining;
		const take = (target) => {
			const amount = Math.min(left, Math.max(0, target));
			left -= amount;
			return amount;
		};
		const needsBps = rules.needs * PERCENT_TO_BPS;
		const savingsBps = rules.savings * PERCENT_TO_BPS;
		const wantsBps = rules.wants * PERCENT_TO_BPS;
		const essentials = take(Math.max(shareOf(income, needsBps) - committed, shareOf(income, MIN_ESSENTIALS_BPS)));
		let savings = take(shareOf(income, savingsBps));
		const wants = take(shareOf(income, wantsBps));
		savings += left;
		left = 0;
		const [pRent, pFixed, pEssentials, pSavings, pWants] = splitByWeights(100, [
			rent,
			fixedTotal,
			essentials,
			savings,
			wants
		]);
		const monthlyNeeds = committed + essentials;
		const target = months * monthlyNeeds;
		const complete = saved >= target;
		const savingsDefs = complete ? SAVINGS_SPLIT.complete : SAVINGS_SPLIT.building;
		const savingsParts = splitByWeights(savings, savingsDefs.map((s) => s.weight));
		const contribution = savingsParts[0];
		const missing = Math.max(0, target - saved);
		const emergencyInfo = {
			months,
			monthlyNeeds,
			target,
			saved,
			missing,
			complete,
			contribution,
			monthsToGoal: complete ? 0 : contribution > 0 ? ceilDiv(missing, contribution) : null
		};
		const essentialsParts = splitByWeights(essentials, ESSENTIALS_SPLIT.map((s) => s.weight));
		const withIds = (defs, values) => defs.map((d, i) => ({
			id: d.id,
			amount: values[i]
		}));
		const buckets = [{
			id: "rent",
			amount: rent,
			percent: pRent,
			locked: true
		}];
		if (fixed.length > 0) buckets.push({
			id: "fixed",
			amount: fixedTotal,
			percent: pFixed,
			locked: true,
			children: fixed.map((f) => ({
				id: f.id,
				name: f.name,
				amount: f.amount
			}))
		});
		buckets.push({
			id: "essentials",
			amount: essentials,
			percent: pEssentials,
			children: withIds(ESSENTIALS_SPLIT, essentialsParts)
		}, {
			id: "savings",
			amount: savings,
			percent: pSavings,
			children: withIds(savingsDefs, savingsParts)
		}, {
			id: "wants",
			amount: wants,
			percent: pWants
		});
		const warnings = [];
		if (remaining === 0) warnings.push("commitments-take-everything");
		else {
			if (committed * BPS > income * 5e3) warnings.push("committed-over-half");
			else if (rent * BPS > income * 3e3) warnings.push("rent-over-comfort");
			const savingsTarget = shareOf(income, savingsBps);
			if (savingsTarget > 0 && savings === 0) warnings.push("no-savings");
			else if (savings < savingsTarget) warnings.push("savings-reduced");
		}
		return {
			status: "ok",
			income,
			rent,
			fixedTotal,
			committed,
			remaining,
			buckets,
			warnings,
			emergency: emergencyInfo
		};
	}
	// src/lib/money.js
	/**
	* Dinero seguro.
	*
	* Regla de oro: NUNCA se guarda ni se opera con decimales (floats). Todo el dinero
	* vive como un ENTERO en la unidad mínima de la moneda ("minor units": céntimos,
	* centavos, o la unidad entera en monedas sin decimales como CLP/JPY).
	* Así 0,10 + 0,20 es exactamente 0,30 y los repartos nunca pierden un céntimo.
	*/
	/** Tope por campo (en unidades mayores) para no salirnos nunca del rango de enteros seguros. */
	const MAX_MAJOR_UNITS = 1e9;
	const CURRENCIES = [
		{
			code: "EUR",
			name: "Euro (€)",
			locale: "es-ES"
		},
		{
			code: "USD",
			name: "Dólar estadounidense (US$)",
			locale: "es-US"
		},
		{
			code: "MXN",
			name: "Peso mexicano (MX$)",
			locale: "es-MX"
		},
		{
			code: "ARS",
			name: "Peso argentino (AR$)",
			locale: "es-AR"
		},
		{
			code: "COP",
			name: "Peso colombiano (COL$)",
			locale: "es-CO"
		},
		{
			code: "CLP",
			name: "Peso chileno (CLP$)",
			locale: "es-CL"
		},
		{
			code: "GBP",
			name: "Libra esterlina (£)",
			locale: "en-GB"
		}
	];
	function currencyInfo(code) {
		return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
	}
	const formatterCache = /* @__PURE__ */ new Map();
	function getFormatter(code) {
		let f = formatterCache.get(code);
		if (!f) {
			const { locale } = currencyInfo(code);
			f = new Intl.NumberFormat(locale, {
				style: "currency",
				currency: currencyInfo(code).code,
				useGrouping: "always"
			});
			formatterCache.set(code, f);
		}
		return f;
	}
	/** Decimales que usa la moneda (2 para EUR, 0 para CLP...). Lo decide Intl, no nosotros. */
	function currencyDigits(code) {
		return getFormatter(code).resolvedOptions().maximumFractionDigits;
	}
	/** Símbolo corto de la moneda según su locale ("€", "US$", "CLP"...). */
	function currencySymbol(code) {
		const part = getFormatter(code).formatToParts(0).find((p) => p.type === "currency");
		return part ? part.value : code;
	}
	/** Formatea un entero en unidades mínimas, p. ej. 120050 EUR -> "1.200,50 €". */
	function formatMoney(minor, code) {
		if (!Number.isSafeInteger(minor)) return "—";
		const digits = currencyDigits(code);
		return getFormatter(code).format(minor / 10 ** digits);
	}
	/** Códigos de error de parseMoney. */
	const MoneyError = Object.freeze({
		EMPTY: "empty",
		NEGATIVE: "negative",
		INVALID: "invalid",
		TOO_MANY_DECIMALS: "too_many_decimals",
		TOO_LARGE: "too_large"
	});
	const ok = (minor) => ({
		ok: true,
		minor
	});
	const fail = (error) => ({
		ok: false,
		error
	});
	const GROUPING = (sep) => new RegExp(`^[1-9]\\d{0,2}(?:\\${sep}\\d{3})+$`);
	/**
	* Convierte el texto que escribe una persona en unidades mínimas (entero).
	*
	* Acepta "1200", "1200,50", "1.200,50", "1,200.50", "€ 1 200,5", "50 €"...
	* Rechaza (en vez de adivinar o redondear en silencio): negativos, letras,
	* notación científica ("1e5"), varios signos, agrupaciones raras ("1.20,5"),
	* más decimales de los que admite la moneda y cantidades enormes.
	*
	* Caso ambiguo documentado: con un único separador seguido de EXACTAMENTE 3
	* dígitos ("1.200", "2,500") se interpreta como separador de miles, porque
	* ninguna moneda soportada usa 3 decimales. La UI siempre muestra
	* "Entendido: ..." para que la persona pueda comprobarlo.
	*/
	function parseMoney(raw, digits = 2) {
		if (typeof raw !== "string") return fail(MoneyError.EMPTY);
		let s = raw.replace(/[\s']/g, "");
		s = s.replace(/[€$£]/g, "");
		if (s === "") return fail(MoneyError.EMPTY);
		if (s.startsWith("-")) return fail(MoneyError.NEGATIVE);
		if (s.startsWith("+")) s = s.slice(1);
		if (!/^[\d.,]+$/.test(s)) return fail(MoneyError.INVALID);
		if (!/\d/.test(s)) return fail(MoneyError.INVALID);
		const hasDot = s.includes(".");
		const hasComma = s.includes(",");
		let intPart;
		let fracPart = "";
		if (hasDot && hasComma) {
			const decimalSep = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
			const thousandsSep = decimalSep === "." ? "," : ".";
			const pieces = s.split(decimalSep);
			if (pieces.length !== 2) return fail(MoneyError.INVALID);
			const [a, b] = pieces;
			if (!GROUPING(thousandsSep).test(a)) return fail(MoneyError.INVALID);
			intPart = a.split(thousandsSep).join("");
			fracPart = b;
		} else if (hasDot || hasComma) {
			const sep = hasDot ? "." : ",";
			const pieces = s.split(sep);
			if (pieces.length > 2) {
				if (!GROUPING(sep).test(s)) return fail(MoneyError.INVALID);
				intPart = pieces.join("");
			} else {
				const [a, b] = pieces;
				if (b.length === 3 && digits < 3 && /^[1-9]\d{0,2}$/.test(a)) intPart = a + b;
				else {
					intPart = a;
					fracPart = b;
				}
			}
		} else intPart = s;
		if (fracPart.length > digits) return fail(MoneyError.TOO_MANY_DECIMALS);
		intPart = intPart.replace(/^0+(?=\d)/, "");
		if (intPart === "") intPart = "0";
		if (intPart.length > 12 || Number(intPart) > 1e9) return fail(MoneyError.TOO_LARGE);
		const frac = fracPart.padEnd(digits, "0");
		const minor = Number(intPart) * 10 ** digits + (frac === "" ? 0 : Number(frac));
		return ok(minor);
	}
	/** Mensaje en español para un código de error de parseMoney. */
	function moneyErrorMessage(error, digits = 2) {
		switch (error) {
			case MoneyError.EMPTY: return "Escribe una cantidad.";
			case MoneyError.NEGATIVE: return "La cantidad no puede ser negativa.";
			case MoneyError.TOO_MANY_DECIMALS: return digits === 0 ? "Esta moneda no usa decimales." : `Usa como máximo ${digits} decimales.`;
			case MoneyError.TOO_LARGE: return `Esa cantidad es demasiado grande (máximo ${MAX_MAJOR_UNITS.toLocaleString("es-ES")}).`;
			default: return "Solo números, por ejemplo 1200 o 1.200,50.";
		}
	}
	// src/lib/validate.js
	/**
	* Validación pura del formulario. La UI NO guarda "es válido / no es válido" en
	* estado: lo deriva siempre de aquí, así nunca puede quedar desincronizado.
	*/
	/** Límites: acotan el tamaño de lo guardado y de lo que se calcula. */
	const MAX_FIXED_EXPENSES = 12;
	const MAX_NAME_LENGTH = 40;
	/** @returns {{ ok: true, minor: number } | { ok: false, error: string }} */
	function validateIncome(form) {
		const parsed = parseMoney(form.incomeText, currencyDigits(form.currency));
		if (!parsed.ok) return parsed;
		if (parsed.minor === 0) return {
			ok: false,
			error: "zero_income"
		};
		return parsed;
	}
	/**
	* El alquiler hay que declararlo SIEMPRE: o una cantidad > 0 o marcar explícitamente
	* "no pago alquiler". Un 0 por defecto olvidado sería justo el fallo que queremos evitar.
	*/
	function validateRent(form, incomeMinor) {
		if (form.noRent) return {
			ok: true,
			minor: 0
		};
		const parsed = parseMoney(form.rentText, currencyDigits(form.currency));
		if (!parsed.ok) return parsed;
		if (parsed.minor === 0) return {
			ok: false,
			error: "zero_rent"
		};
		if (typeof incomeMinor === "number" && parsed.minor > incomeMinor) return {
			ok: false,
			error: "rent_exceeds_income",
			shortfall: parsed.minor - incomeMinor
		};
		return parsed;
	}
	/**
	* Otros gastos fijos (opcionales). Cada fila declarada debe tener un importe > 0:
	* una fila vacía NO se ignora en silencio, se pide completarla o quitarla.
	* Además, alquiler + fijos no pueden superar el dinero.
	*
	* @returns {{ items: {id:string,name:string,result:object}[], total: number, ok: boolean,
	*             error: null | {code:'commitments_exceed_income', shortfall:number} }}
	*/
	function validateFixedExpenses(form, incomeMinor, rentMinor) {
		const digits = currencyDigits(form.currency);
		const items = form.fixedExpenses.map((item) => {
			const parsed = parseMoney(item.amountText, digits);
			const result = parsed.ok && parsed.minor === 0 ? {
				ok: false,
				error: "zero_fixed"
			} : parsed;
			return {
				id: item.id,
				name: item.name.trim() || "Gasto fijo",
				result
			};
		});
		const allOk = items.every((i) => i.result.ok);
		const total = allOk ? items.reduce((sum, i) => sum + i.result.minor, 0) : 0;
		let error = null;
		if (allOk && typeof incomeMinor === "number" && typeof rentMinor === "number" && rentMinor + total > incomeMinor) error = {
			code: "commitments_exceed_income",
			shortfall: rentMinor + total - incomeMinor
		};
		return {
			items,
			total,
			ok: allOk && error === null,
			error
		};
	}
	/** Ahorro actual del fondo de emergencia: opcional (vacío = 0). */
	function validateEmergencySaved(form) {
		if (form.emergency.savedText.trim() === "") return {
			ok: true,
			minor: 0
		};
		return parseMoney(form.emergency.savedText, currencyDigits(form.currency));
	}
	/** Paso máximo al que se puede llegar: 0 = dinero, 1 = alquiler y gastos fijos, 2 = reparto. */
	function reachableStep({ income, rent, fixed }) {
		if (!income.ok) return 0;
		return rent.ok && fixed.ok ? 2 : 1;
	}
	/** Valida todo el formulario de una vez. */
	function validateForm(form) {
		const income = validateIncome(form);
		const rent = validateRent(form, income.ok ? income.minor : void 0);
		const fixed = validateFixedExpenses(form, income.ok ? income.minor : void 0, rent.ok ? rent.minor : void 0);
		return {
			income,
			rent,
			fixed,
			emergencySaved: validateEmergencySaved(form),
			step: reachableStep({
				income,
				rent,
				fixed
			})
		};
	}
	// src/lib/schema.js
	function createDefaultForm() {
		return {
			currency: "EUR",
			incomeText: "",
			rentText: "",
			noRent: false,
			fixedExpenses: [],
			preset: DEFAULT_PRESET,
			custom: { ...DEFAULT_RULES },
			emergency: {
				months: 3,
				savedText: ""
			}
		};
	}
	/** Siguiente id libre para un gasto fijo (determinista: máximo numérico + 1). */
	function nextFixedId(items) {
		let max = 0;
		for (const { id } of items) if (/^\d{1,9}$/.test(id)) max = Math.max(max, Number(id));
		return String(max + 1);
	}
	// src/labels.js
	const BUCKET_LABELS = {
		rent: {
			name: "Alquiler",
			hint: "Gasto seguro: se aparta primero y entero."
		},
		fixed: {
			name: "Otros gastos fijos",
			hint: "También seguros: se apartan antes de repartir."
		},
		essentials: {
			name: "Necesidades",
			hint: "Lo básico para vivir, además de lo fijo."
		},
		savings: {
			name: "Ahorro",
			hint: "Págate a ti primero."
		},
		wants: {
			name: "Ocio y caprichos",
			hint: "Salidas, suscripciones, compras."
		}
	};
	const CHILD_LABELS = {
		food: "Comida y supermercado",
		transport: "Transporte",
		utilities: "Luz, agua, internet y móvil",
		health: "Salud y básicos imprevistos",
		emergency: "Fondo de emergencia",
		goals: "Metas e inversión"
	};
	const RULE_LABELS = {
		needs: "Necesidades",
		savings: "Ahorro",
		wants: "Ocio"
	};
	const WARNING_LABELS = {
		"commitments-take-everything": "Tus gastos seguros (alquiler y fijos) se llevan todo el dinero: no queda nada para comer, ahorrar ni imprevistos. Revisa si faltan ingresos o si las cantidades son correctas.",
		"committed-over-half": "Tus gastos seguros (alquiler y fijos) superan el 50 % de tu dinero. Los aparté enteros, protegí las necesidades y recorté el ocio antes que el ahorro.",
		"rent-over-comfort": "Tu alquiler supera el 30 % de tu dinero, el límite que suele recomendarse para vivienda. El reparto funciona, pero tienes menos margen para imprevistos.",
		"no-savings": "Con estos gastos seguros no queda margen para ahorrar este mes.",
		"savings-reduced": "El ahorro queda por debajo de lo que pediste porque los gastos seguros se comen demasiado."
	};
	/** Mensaje en español para el resultado de validateIncome / validateRent / gastos fijos. */
	function validationMessage(result, { digits, currency }) {
		switch (result.error) {
			case "zero_income": return "Necesito una cantidad mayor que 0.";
			case "zero_rent": return "Si no pagas alquiler, marca la casilla «No pago alquiler».";
			case "zero_fixed": return "Escribe el importe o quita esta fila.";
			case "rent_exceeds_income": return `El alquiler es mayor que tu dinero: te faltarían ${formatMoney(result.shortfall, currency)}. Revisa las cantidades.`;
			default: return moneyErrorMessage(result.error, digits);
		}
	}
	const commitmentsMessage = (shortfall, currency) => `Entre el alquiler y los gastos fijos superas tu dinero: te faltarían ${formatMoney(shortfall, currency)}. Revisa las cantidades.`;
	exports.BUCKET_LABELS = BUCKET_LABELS;
	exports.CHILD_LABELS = CHILD_LABELS;
	exports.CURRENCIES = CURRENCIES;
	exports.CUSTOM_PRESET = CUSTOM_PRESET;
	exports.DEFAULT_PRESET = DEFAULT_PRESET;
	exports.EMERGENCY_MONTHS = EMERGENCY_MONTHS;
	exports.MAX_FIXED_EXPENSES = MAX_FIXED_EXPENSES;
	exports.MAX_NAME_LENGTH = MAX_NAME_LENGTH;
	exports.PRESETS = PRESETS;
	exports.RULE_KEYS = RULE_KEYS;
	exports.RULE_LABELS = RULE_LABELS;
	exports.WARNING_LABELS = WARNING_LABELS;
	exports.adjustRules = adjustRules;
	exports.commitmentsMessage = commitmentsMessage;
	exports.computePlan = computePlan;
	exports.createDefaultForm = createDefaultForm;
	exports.currencyDigits = currencyDigits;
	exports.currencySymbol = currencySymbol;
	exports.formatMoney = formatMoney;
	exports.nextFixedId = nextFixedId;
	exports.rulesFor = rulesFor;
	exports.validateForm = validateForm;
	exports.validationMessage = validationMessage;
	return exports;
})({});
