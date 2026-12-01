"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapGatewayField = mapGatewayField;
exports.mapGatewayFields = mapGatewayFields;
exports.fieldsFromIntegrationScreen = fieldsFromIntegrationScreen;
exports.fieldsFromProductCollect = fieldsFromProductCollect;
exports.productNeedsLocalCollect = productNeedsLocalCollect;
exports.fieldsFromFormioComponents = fieldsFromFormioComponents;
exports.hiddenDefaultsFromIntegrationScreen = hiddenDefaultsFromIntegrationScreen;
exports.displayHtmlFromIntegrationScreen = displayHtmlFromIntegrationScreen;
exports.productJourneyHint = productJourneyHint;
/** Mappe un champ produit / écran gateway vers JourneyField (p2-dynamic-form). */
function mapGatewayField(raw) {
    const r = raw;
    const name = String(r['name'] ?? r['code'] ?? r['id'] ?? r['key'] ?? '').trim();
    const label = String(r['label'] ?? name);
    const type = String(r['type'] ?? 'TEXT').toUpperCase();
    const options = extractOptions(r['options'] ?? r['values'] ?? r['data']);
    const min = numOrUndef(r['min'] ?? r['minimum']);
    const max = numOrUndef(r['max'] ?? r['maximum']);
    return {
        code: name || 'field',
        label,
        type: fieldType(name, type),
        required: isRequired(r),
        placeholder: r['placeholder'] != null ? String(r['placeholder']) : undefined,
        pattern: r['pattern'] != null ? String(r['pattern']) : undefined,
        options,
        min,
        max
    };
}
function mapGatewayFields(fields) {
    return (fields || [])
        .map((f) => mapGatewayField(f))
        .filter((f) => !!f.code);
}
/**
 * Champs à afficher pour un IntegrationScreen FORM.
 * Préfère Form.io `components[]` (types/options riches), enrichit `fields[]` plats.
 */
function fieldsFromIntegrationScreen(screen) {
    if (!screen)
        return [];
    // Le `fields[]` aplati par le backend perd la nature des composants du schéma :
    // sans ce filtre, un champ technique (`destRail`) ou un bloc de texte
    // (`recapSummary`) s'afficherait comme champ à saisir.
    const skip = schemaComponents(screen.formSchema).nonInput;
    const visible = (f) => !skip.has(f.code);
    const fromSchema = fieldsFromFormioComponents(screen.formSchema).filter(visible);
    const fromFields = mapGatewayFields(screen.fields).filter(visible);
    if (fromSchema.length && fromFields.length) {
        return mergeFieldLists(fromFields, fromSchema);
    }
    if (fromSchema.length)
        return fromSchema;
    if (fromFields.length)
        return fromFields;
    // JSON Schema properties (fallback rare)
    const schema = screen.formSchema;
    if (schema && typeof schema === 'object') {
        const props = schema.properties;
        if (props && typeof props === 'object') {
            return Object.entries(props).map(([code, def]) => mapGatewayField({
                name: code,
                label: def['title'] ?? def['label'] ?? code,
                type: String(def['type'] ?? 'TEXT'),
                required: Array.isArray(schema.required)
                    ? schema.required.includes(code)
                    : false
            }));
        }
    }
    return [];
}
/** Lookup + amount pour collecte locale PREPAID (avant POST /bill-payment). */
function fieldsFromProductCollect(lookupFields, amountFields) {
    return [...mapGatewayFields(lookupFields), ...mapGatewayFields(amountFields)];
}
function productNeedsLocalCollect(product) {
    const journey = String(product.journeyCode || '').toUpperCase();
    const amounts = product.amountFields || [];
    if (amounts.length > 0)
        return true;
    if (journey === 'PREPAID')
        return true;
    const policy = String(product.amountPolicy || '').toUpperCase();
    return policy === 'EDITABLE';
}
/** Parse Form.io components (récursif panels/columns). */
function fieldsFromFormioComponents(formSchema) {
    if (!formSchema || typeof formSchema !== 'object')
        return [];
    const components = formSchema['components'];
    if (!Array.isArray(components))
        return [];
    const out = [];
    walkFormioComponents(components, out);
    return out;
}
function walkFormioComponents(components, out) {
    for (const raw of components) {
        if (!raw || typeof raw !== 'object')
            continue;
        const c = raw;
        const type = String(c['type'] || '').toLowerCase();
        const key = c['key'] != null ? String(c['key']).trim() : '';
        if (type === 'button' || type === 'htmlelement' || type === 'content')
            continue;
        // Les composants masqués ne se saisissent pas : leur valeur est reprise
        // séparément par `hiddenDefaultsFromIntegrationScreen`.
        if (isHiddenComponent(c))
            continue;
        if (type === 'panel' ||
            type === 'fieldset' ||
            type === 'well' ||
            type === 'tabs' ||
            type === 'table') {
            if (Array.isArray(c['components'])) {
                walkFormioComponents(c['components'], out);
            }
            continue;
        }
        if (type === 'columns' && Array.isArray(c['columns'])) {
            for (const col of c['columns']) {
                if (Array.isArray(col['components'])) {
                    walkFormioComponents(col['components'], out);
                }
            }
            continue;
        }
        if (!key || key === 'submit')
            continue;
        const validate = c['validate'] || {};
        const data = c['data'] || {};
        out.push(mapGatewayField({
            name: key,
            label: c['label'] ?? key,
            type: formioTypeToGateway(type),
            required: isTruthy(validate['required']) || isTruthy(c['required']),
            placeholder: c['placeholder'],
            pattern: validate['pattern'],
            options: extractOptions(c['values'] ?? c['data'] ?? data['values']),
            min: validate['min'] ?? c['min'],
            max: validate['max'] ?? c['max'],
            defaultValue: c['defaultValue']
        }));
    }
}
/**
 * Valeurs des composants `hidden` du schéma : jamais affichées, mais attendues
 * par le backend au submit (ex. `destRail: CORIS_MONEY` sur un virement wallet).
 */
function hiddenDefaultsFromIntegrationScreen(screen) {
    return schemaComponents(screen?.formSchema).defaults;
}
/**
 * Contenu d'affichage du schéma (`htmlelement` / `content`) : le récapitulatif
 * calculé par le backend (montant, frais, source, destination) arrive par là.
 */
function displayHtmlFromIntegrationScreen(screen) {
    return schemaComponents(screen?.formSchema).html.join('');
}
/** Composants non saisissables du schéma : clés à ignorer, défauts, contenus affichables. */
function schemaComponents(formSchema) {
    const acc = { nonInput: new Set(), defaults: {}, html: [] };
    const components = formSchema?.['components'];
    if (Array.isArray(components)) {
        scanComponents(components, acc);
    }
    return acc;
}
function scanComponents(components, acc) {
    for (const raw of components) {
        if (!raw || typeof raw !== 'object')
            continue;
        const c = raw;
        if (Array.isArray(c['components'])) {
            scanComponents(c['components'], acc);
        }
        if (Array.isArray(c['columns'])) {
            for (const col of c['columns']) {
                if (Array.isArray(col['components'])) {
                    scanComponents(col['components'], acc);
                }
            }
        }
        const type = String(c['type'] || '').toLowerCase();
        const key = c['key'] != null ? String(c['key']).trim() : '';
        if (!key || key === 'submit')
            continue;
        if (type === 'htmlelement' || type === 'content') {
            acc.nonInput.add(key);
            const content = c['content'] ?? c['html'];
            if (typeof content === 'string' && content.trim()) {
                acc.html.push(content);
            }
            continue;
        }
        if (isHiddenComponent(c)) {
            acc.nonInput.add(key);
            if (c['defaultValue'] != null)
                acc.defaults[key] = c['defaultValue'];
        }
    }
}
function isHiddenComponent(c) {
    return String(c['type'] || '').toLowerCase() === 'hidden' || isTruthy(c['hidden']);
}
function formioTypeToGateway(type) {
    switch (type) {
        case 'number':
            return 'NUMBER';
        case 'currency':
            return 'MONEY';
        case 'phoneNumber':
            return 'PHONE';
        case 'email':
            return 'EMAIL';
        case 'datetime':
        case 'day':
            return 'DATE';
        case 'select':
        case 'radio':
        case 'selectboxes':
            return 'SELECT';
        case 'checkbox':
            return 'CHECKBOX';
        case 'textarea':
        case 'textfield':
        case 'password':
        default:
            return 'TEXT';
    }
}
function mergeFieldLists(base, rich) {
    const byCode = new Map(rich.map((f) => [f.code, f]));
    const merged = base.map((f) => {
        const r = byCode.get(f.code);
        if (!r)
            return f;
        return {
            ...f,
            type: r.type !== 'TEXT' || f.type === 'TEXT' ? r.type : f.type,
            options: f.options?.length ? f.options : r.options,
            label: f.label || r.label,
            required: f.required || r.required,
            min: f.min ?? r.min,
            max: f.max ?? r.max,
            placeholder: f.placeholder ?? r.placeholder,
            pattern: f.pattern ?? r.pattern
        };
    });
    const seen = new Set(merged.map((f) => f.code));
    for (const r of rich) {
        if (!seen.has(r.code))
            merged.push(r);
    }
    return merged;
}
function extractOptions(raw) {
    if (!raw)
        return undefined;
    if (Array.isArray(raw)) {
        const opts = raw
            .map((o) => {
            if (typeof o === 'string' || typeof o === 'number') {
                return { label: String(o), value: String(o) };
            }
            if (o && typeof o === 'object') {
                const m = o;
                const value = m['value'] ?? m['id'] ?? m['code'] ?? m['label'];
                const label = m['label'] ?? m['name'] ?? value;
                if (value == null)
                    return null;
                return { label: String(label), value: String(value) };
            }
            return null;
        })
            .filter((o) => !!o);
        return opts.length ? opts : undefined;
    }
    if (typeof raw === 'object') {
        const data = raw;
        if (Array.isArray(data['values']))
            return extractOptions(data['values']);
    }
    return undefined;
}
/**
 * Un champ numérique nommé `amount` est un montant. Les schémas backend le
 * déclarent en `number` Form.io, ce qui le priverait de la saisie monétaire.
 */
function fieldType(name, rawType) {
    const type = normalizeFieldType(rawType);
    return type === 'NUMBER' && name.toLowerCase() === 'amount' ? 'MONEY' : type;
}
function normalizeFieldType(type) {
    switch (type.toUpperCase()) {
        case 'MONEY':
        case 'AMOUNT':
        case 'CURRENCY':
            return 'MONEY';
        case 'NUMBER':
        case 'INTEGER':
        case 'DECIMAL':
            return 'NUMBER';
        case 'PHONE':
        case 'TEL':
        case 'MSISDN':
            return 'PHONE';
        case 'EMAIL':
            return 'EMAIL';
        case 'DATE':
        case 'DATETIME':
            return 'DATE';
        case 'SELECT':
        case 'ENUM':
        case 'RADIO':
            return 'SELECT';
        case 'CHECKBOX':
        case 'BOOLEAN':
        case 'BOOL':
            return 'CHECKBOX';
        default:
            return 'TEXT';
    }
}
function isRequired(r) {
    if (isTruthy(r['required']))
        return true;
    const validate = r['validate'];
    if (validate && typeof validate === 'object') {
        return isTruthy(validate['required']);
    }
    return false;
}
function isTruthy(v) {
    return v === true || v === 'true' || v === 1 || v === '1';
}
function numOrUndef(v) {
    if (v == null || v === '')
        return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
}
/** Libellé parcours produit pour l’UI. */
function productJourneyHint(journeyCode, lookupMode) {
    const j = (journeyCode || '').toUpperCase();
    if (j === 'PREPAID')
        return 'Prépayé';
    if (j === 'OPEN_BILLS')
        return 'Factures ouvertes';
    const l = (lookupMode || '').toUpperCase();
    if (l === 'BILL_REF')
        return 'Réf. facture';
    if (l === 'SUBSCRIBER')
        return 'Réf. client';
    if (l === 'BOTH')
        return 'Client ou facture';
    return journeyCode || lookupMode || 'Produit';
}
