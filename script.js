import { pointProblems, powerProblems, shuffle } from './problems.js';
import { connectGraph } from './geogebra.js';

const worlds = [
    {
        name: 'Pendiente en un punto',
        hint: 'Mueve el punto A sobre la curva. La pendiente de la tangente es la derivada en ese punto.',
        problems: pointProblems
    },
    {
        name: 'Regla de la potencia',
        hint: 'Multiplica el coeficiente por el exponente y réstale uno al exponente. En GeoGebra puedes comprobar la pendiente para distintos valores de x.',
        problems: powerProblems
    }
];
const maxLives = 3;
const goal = 4;
const roundDuration = 18_000;
const boostDelay = 3_000;
const boostDuration = 950;
const feedbackDuration = 2600;

const byId = id => document.getElementById(id);
const graph = connectGraph();
const startButton = byId('start-button');
const graphButton = byId('geogebra-open-button');
const boostButton = byId('boost-button');
const results = byId('results-dialog');
const resultAction = byId('results-action');
const track = byId('game-area');
const lanes = [...track.querySelectorAll('.lane')];
const feedback = byId('round-feedback');
const timeProgress = byId('time-progress');
const timer = byId('timer');
const volume = byId('volume-slider');
const mute = byId('mute-button');
const music = byId('music-bg');
const correctSound = byId('sfx-correct');
const wrongSound = byId('sfx-wrong');

let worldIndex = 0;
let completedScore = 0;
let lives = maxLives;
let streak = 0;
let score = 0;
let correct = 0;
let mistakes = 0;
let deck = [];
let lastProblem;
let round;
let frame;
let lastTime;
let muted = false;

function syncAudio() {
    const level = Number(volume.value) / 100;
    for (const sound of [music, correctSound, wrongSound]) {
        sound.volume = level;
        sound.muted = muted;
    }
    mute.setAttribute('aria-pressed', String(muted));
    if (round && !document.hidden && !graph.dialog.open && !muted && level > 0) {
        if (music.paused) void music.play().catch(() => {});
    } else {
        music.pause();
    }
}

function updateScore() {
    byId('score').textContent = completedScore + score;
    byId('lives').textContent = `${lives} / ${maxLives}`;
    byId('streak-tracker').textContent = `${streak} / ${goal}`;
    [...byId('streak-bars').children].forEach((bar, index) => bar.classList.toggle('filled', index < streak));
}

function updateTime() {
    const remaining = Math.max(0, (1 - round.progress) * roundDuration / round.speed);
    const seconds = Math.ceil(remaining / 1000);
    if (timeProgress.value !== seconds) {
        timeProgress.value = seconds;
        timer.textContent = `${seconds} s`;
    }
    track.style.setProperty('--travel', round.progress);
    const boostDisabled = String(round.resolved || round.selected === null || round.elapsed < boostDelay || round.speed > 1);
    if (boostButton.getAttribute('aria-disabled') !== boostDisabled) {
        boostButton.setAttribute('aria-disabled', boostDisabled);
    }
}

function nextProblem() {
    if (!deck.length) {
        deck = shuffle(worlds[worldIndex].problems());
        if (deck.at(-1).formula === lastProblem?.formula && deck.at(-1).target === lastProblem.target) {
            deck.unshift(deck.pop());
        }
    }
    lastProblem = deck.pop();
    return lastProblem;
}

function startRound() {
    const problem = nextProblem();
    round = {
        problem,
        answers: shuffle(problem.answers),
        selected: null,
        elapsed: 0,
        progress: 0,
        speed: 1,
        resolved: false,
        feedbackTime: 0
    };
    byId('problem-prompt').textContent = `Encuentra ${problem.target}`;
    byId('function-display').textContent = problem.formula;
    track.style.setProperty('--lane', 1);
    lanes.forEach((lane, index) => {
        lane.disabled = false;
        lane.setAttribute('aria-disabled', 'false');
        lane.setAttribute('aria-pressed', 'false');
        lane.setAttribute('aria-label', `Carril ${index + 1}. Respuesta ${round.answers[index]}`);
        lane.querySelector('.gate').textContent = round.answers[index];
        delete lane.dataset.result;
    });
    updateTime();
}

function startLevel() {
    const world = worlds[worldIndex];
    lives = maxLives;
    score = streak = correct = mistakes = 0;
    deck = [];
    byId('world-number').textContent = `Mundo ${worldIndex + 1} de ${worlds.length}`;
    byId('world-title').textContent = world.name;
    byId('world-hint').textContent = world.hint;
    feedback.textContent = '';
    delete feedback.dataset.result;
    updateScore();
    startRound();
    startButton.hidden = true;
    graphButton.hidden = false;
    track.focus({ preventScroll: true });
    resume();
}

function selectLane(index) {
    if (!round || round.resolved || graph.dialog.open) return;
    round.selected = index;
    track.style.setProperty('--lane', index);
    lanes.forEach((lane, laneIndex) => lane.setAttribute('aria-pressed', String(laneIndex === index)));
    updateTime();
}

function boost() {
    if (boostButton.getAttribute('aria-disabled') === 'true' || graph.dialog.open) return;
    round.speed = Math.max(1.01, (1 - round.progress) * roundDuration / boostDuration);
    updateTime();
}

function resolveRound() {
    round.resolved = true;
    const correctLane = round.answers.indexOf(round.problem.correct);
    const hit = round.selected === correctLane;
    if (hit) {
        correct++;
        streak++;
        score += 10 * streak;
    } else {
        mistakes++;
        lives--;
        streak = 0;
    }
    lanes[correctLane].dataset.result = 'correct';
    if (!hit && round.selected !== null) lanes[round.selected].dataset.result = 'incorrect';
    lanes.forEach(lane => lane.setAttribute('aria-disabled', 'true'));
    const resultText = hit ? '¡Correcto!' : (round.selected === null ? 'Se acabó el tiempo.' : 'Respuesta incorrecta.');
    feedback.textContent = `${resultText} ${round.problem.explanation}`;
    feedback.dataset.result = hit ? 'correct' : 'incorrect';
    const sound = hit ? correctSound : wrongSound;
    if (!muted && Number(volume.value) > 0) {
        sound.currentTime = 0;
        void sound.play().catch(() => {});
    }
    updateScore();
}

function finishLevel() {
    const passed = lives > 0;
    const won = passed && worldIndex === worlds.length - 1;
    round = null;
    syncAudio();
    byId('results-world').textContent = worlds[worldIndex].name;
    byId('results-title').textContent = won ? '¡Carrera completada!' : (passed ? '¡Mundo superado!' : 'Te quedaste sin vidas');
    byId('results-summary').textContent = `${correct} aciertos y ${mistakes} fallos en este mundo. ${completedScore + score} puntos en la carrera.`;
    resultAction.textContent = won ? 'Jugar de nuevo' : (passed ? 'Siguiente mundo' : 'Reintentar mundo');
    resultAction.onclick = () => {
        if (won) {
            worldIndex = 0;
            completedScore = 0;
        } else if (passed) {
            worldIndex++;
            completedScore += score;
        }
        results.close();
        startLevel();
    };
    results.showModal();
}

function tick(timestamp) {
    frame = undefined;
    const elapsed = lastTime === undefined ? 0 : timestamp - lastTime;
    lastTime = timestamp;
    if (round.resolved) {
        round.feedbackTime += elapsed;
        if (round.feedbackTime >= feedbackDuration) {
            if (lives === 0 || streak === goal) finishLevel();
            else startRound();
        }
    } else {
        round.elapsed += elapsed;
        round.progress = Math.min(1, round.progress + elapsed * round.speed / roundDuration);
        if (round.progress === 1) resolveRound();
        updateTime();
    }
    if (round) frame = requestAnimationFrame(tick);
}

function pause() {
    cancelAnimationFrame(frame);
    frame = lastTime = undefined;
    syncAudio();
}

function resume() {
    if (!round || document.hidden || graph.dialog.open) return;
    frame ??= requestAnimationFrame(tick);
    syncAudio();
}

startButton.addEventListener('click', startLevel);
lanes.forEach((lane, index) => lane.addEventListener('click', () => selectLane(index)));
boostButton.addEventListener('click', boost);
graphButton.addEventListener('click', () => {
    if (!round) return;
    graph.open(round.problem);
    pause();
});
graph.dialog.addEventListener('close', resume);
results.addEventListener('cancel', event => event.preventDefault());
document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else resume();
});
volume.addEventListener('input', syncAudio);
mute.addEventListener('click', () => {
    muted = !muted;
    syncAudio();
});

const moves = { a: -1, arrowleft: -1, d: 1, arrowright: 1 };
const boostKeys = ['s', ' ', 'arrowdown'];
document.addEventListener('keydown', event => {
    if (!round || round.resolved || graph.dialog.open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input, textarea, select, a, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (['1', '2', '3'].includes(key)) {
        selectLane(Number(key) - 1);
    } else if (Object.hasOwn(moves, key)) {
        selectLane(Math.min(2, Math.max(0, (round.selected ?? 1) + moves[key])));
    } else if (boostKeys.includes(key) && (key !== ' ' || !event.target.closest('button'))) {
        boost();
    } else {
        return;
    }
    event.preventDefault();
});
