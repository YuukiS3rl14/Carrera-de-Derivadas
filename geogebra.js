const loaderUrl = 'https://www.geogebra.org/apps/deployggb.js';
const loadTimeout = 15_000;
const displayNumber = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 3 });

function loadWithTimeout(setup) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(new Error('Tiempo de carga agotado')), loadTimeout);
        const finish = (error, result) => {
            clearTimeout(timer);
            if (error) reject(error);
            else resolve(result);
        };
        try {
            setup(finish);
        } catch (error) {
            finish(error);
        }
    });
}

async function loadScript() {
    if (typeof window.GGBApplet === 'function') return;
    const script = document.createElement('script');
    script.src = loaderUrl;
    try {
        await loadWithTimeout(finish => {
            script.onload = () => finish(typeof window.GGBApplet === 'function' ? null : new Error('Constructor no disponible'));
            script.onerror = () => finish(new Error('Script de GeoGebra no disponible'));
            document.head.append(script);
        });
    } catch (error) {
        script.remove();
        throw error;
    }
}

export function connectGraph() {
    const dialog = document.querySelector('#geogebra-dialog');
    const hint = document.querySelector('#geogebra-hint');
    const frame = document.querySelector('#graph-frame');
    const mount = document.querySelector('#graph-mount');
    const message = document.querySelector('#graph-message');
    const status = document.querySelector('#graph-status');
    const retry = document.querySelector('#graph-retry');
    const readout = document.querySelector('#geogebra-readout');
    const slider = document.querySelector('#graph-x');
    const pointX = document.querySelector('#point-x');
    const slope = document.querySelector('#point-slope');
    let api, loading, problem, renderedProblem, dimensions, zoom, readFrame;
    let attempt = 0;

    function resizeGraph() {
        if (!dialog.open || !api) return;
        const width = mount.clientWidth;
        const height = mount.clientHeight;
        if (!width || !height || (dimensions?.width === width && dimensions.height === height)) return;
        api.setSize(width, height);
        dimensions = { width, height };
        if (zoom) api.setCoordSystem(...zoom);
    }

    async function initialize() {
        await loadScript();
        const host = document.createElement('div');
        host.id = `geogebra-applet-${++attempt}`;
        mount.replaceChildren(host);
        try {
            const applet = await loadWithTimeout(finish => {
                const instance = new window.GGBApplet({
                    id: `derivadasGraph${attempt}`,
                    appName: 'classic',
                    perspective: 'G',
                    width: mount.clientWidth || 340,
                    height: mount.clientHeight || 280,
                    language: 'es',
                    showMenuBar: false,
                    showToolBar: false,
                    showAlgebraInput: false,
                    enableRightClick: false,
                    enableShiftDragZoom: false,
                    appletOnLoad: graph => {
                        if (host.isConnected) finish(null, graph);
                        else graph.remove();
                    }
                }, true);
                instance.inject(host.id);
            });
            applet.setErrorDialogsActive(false);
            applet.setPointCapture(1, 0);
            return applet;
        } catch (error) {
            host.remove();
            throw error;
        }
    }

    function updateReadout() {
        readFrame = null;
        const x = api.getXcoord('A');
        const m = api.getValue('m');
        if (!Number.isFinite(x) || !Number.isFinite(m)) return;
        slider.value = x;
        const format = value => displayNumber.format(Math.abs(value) < 0.0005 ? 0 : value);
        pointX.value = format(x);
        slope.value = format(m);
        slider.setAttribute('aria-valuetext', `${format(x)}. Pendiente ${format(m)}`);
    }

    function renderProblem() {
        if (renderedProblem === problem) return;
        api.newConstruction();
        const commands = [`f(x) = ${problem.expression}`, 'A = Point[f]', 't = Tangent[A, f]', 'm = Slope[t]'];
        if (!commands.every(command => api.evalCommand(command))) {
            throw new Error('No se pudo crear la construcción');
        }
        api.setGridVisible(true);
        api.setColor('f', 78, 65, 172);
        api.setColor('A', 193, 57, 83);
        api.setColor('t', 2, 109, 98);
        api.setLineThickness('f', 5);
        api.setLabelVisible('A', true);
        api.setVisible('m', false);

        const values = Array.from({ length: 21 }, (_, index) => problem.valueAt((index - 10) * 0.21));
        const min = Math.min(0, ...values);
        const max = Math.max(0, ...values);
        const margin = Math.max(1, (max - min) * 0.14);
        zoom = [-2.25, 2.25, min - margin, max + margin];
        api.setCoordSystem(...zoom);
        api.setCoords('A', 0, problem.valueAt(0));
        api.registerObjectUpdateListener('A', () => {
            if (readFrame === null || readFrame === undefined) readFrame = requestAnimationFrame(updateReadout);
        });
        updateReadout();
        renderedProblem = problem;
    }

    async function showGraph() {
        message.hidden = false;
        readout.hidden = true;
        retry.hidden = true;
        status.textContent = 'Cargando la gráfica de GeoGebra…';
        try {
            if (!api) {
                loading ??= initialize().finally(() => { loading = null; });
                api = await loading;
            }
            if (!dialog.open) return;
            resizeGraph();
            renderProblem();
            message.hidden = true;
            readout.hidden = false;
        } catch {
            if (!dialog.open) return;
            status.textContent = 'No se pudo cargar la gráfica. Comprueba tu conexión o vuelve a la pista para seguir jugando.';
            retry.hidden = false;
        }
    }

    function open(nextProblem) {
        problem = nextProblem;
        hint.textContent = problem.point === null
            ? `${problem.formula}. Mueve A o usa el control de x. Compara la pendiente en x = 1 y en x = 2 con las opciones de la pista.`
            : `${problem.formula}. Mueve A o usa el control de x hasta el valor pedido para ${problem.target}. Lee la pendiente m.`;
        dialog.showModal();
        void showGraph();
    }

    document.querySelector('#geogebra-close-button').addEventListener('click', () => dialog.close());
    retry.addEventListener('click', showGraph);
    slider.addEventListener('input', () => {
        const x = Number(slider.value);
        api.setCoords('A', x, problem.valueAt(x));
    });
    new ResizeObserver(resizeGraph).observe(frame);

    return { dialog, open };
}
