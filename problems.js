const superscripts = ['', '', '²', '³', '⁴', '⁵'];
const numberLabel = value => String(value).replace('-', '−');

function polynomial(terms, forGeoGebra = false) {
    return terms.filter(([coefficient]) => coefficient !== 0).map(([coefficient, exponent], index) => {
        const negative = forGeoGebra ? '-' : '−';
        const sign = coefficient < 0 ? negative : '+';
        const prefix = index === 0 ? (coefficient < 0 ? sign : '') : ` ${sign} `;
        const magnitude = Math.abs(coefficient);
        if (!exponent) return prefix + magnitude;
        const factor = magnitude === 1 ? '' : `${magnitude}${forGeoGebra ? '*' : ''}`;
        const power = exponent < 2 ? '' : (forGeoGebra ? `^${exponent}` : superscripts[exponent]);
        return `${prefix}${factor}x${power}`;
    }).join('') || '0';
}

export function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
}

function makeProblem(terms, point, distractors) {
    const derivative = terms.filter(([, exponent]) => exponent > 0)
        .map(([coefficient, exponent]) => [coefficient * exponent, exponent - 1]);
    const evaluate = (expression, x) => expression.reduce((sum, [a, n]) => sum + a * x ** n, 0);
    const formula = `f(x) = ${polynomial(terms)}`;
    const derivativeLabel = `f′(x) = ${polynomial(derivative)}`;
    const correct = point === null ? polynomial(derivative) : numberLabel(evaluate(derivative, point));
    const target = point === null ? 'f′(x)' : `f′(${numberLabel(point)})`;
    const wrong = [...new Set(distractors)].filter(answer => answer !== correct).slice(0, 2);

    return {
        formula,
        target,
        point,
        correct,
        answers: [correct, ...wrong],
        explanation: point === null ? derivativeLabel : `${derivativeLabel} → ${target} = ${correct}`,
        expression: polynomial(terms, true),
        valueAt: x => evaluate(terms, x)
    };
}

export function pointProblems() {
    const problems = [];
    for (const a of [-3, -2, -1, 1, 2, 3]) {
        for (const b of [-2, -1, 1, 2]) {
            for (const x of [-2, -1, 1, 2]) {
                const c = b > 0 ? -1 : 1;
                const slope = 2 * a * x + b;
                const wrong = [a * x ** 2 + b * x + c, 2 * a * x, a * x + b, slope + 1, slope - 1];
                problems.push(makeProblem([[a, 2], [b, 1], [c, 0]], x, wrong.map(numberLabel)));
            }
        }
    }
    return problems;
}

export function powerProblems() {
    const problems = [];
    for (const a of [-4, -3, -2, -1, 1, 2, 3, 4]) {
        for (const n of [2, 3, 4, 5]) {
            const wrong = [[[a * n, n]], [[a, n - 1]]].map(terms => polynomial(terms));
            problems.push(makeProblem([[a, n]], null, wrong));
        }
    }
    return problems;
}
