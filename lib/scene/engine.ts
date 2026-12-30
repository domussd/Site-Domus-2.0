import {
  BufferAttribute, BufferGeometry, CustomBlending, Group, LineSegments, MathUtils, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, PerspectiveCamera, Plane, PlaneGeometry, Points, Raycaster, Scene, ShaderMaterial, Vector2,
  Vector3, WebGLRenderer,
} from 'three';
import { createFormations, type FormationName } from './formations';
import { filmFrame } from './film-frame';
import { hudFragment, hudVertex, moteFragment, moteVertex, swarmFragment, swarmVertex } from './shaders';

/** Pose do conjunto. `narrow` ajusta a escala no celular; `hud`, a força dos anéis;
 * `narrowY`, a altura no celular; `still` prende a peça (sem flutuar nem seguir o ponteiro); `focus` desloca o plano em foco; `aperture` é a abertura da lente. `x` é fração da meia-largura da tela, para acompanhar qualquer proporção. */
type Pose = { x: number; y: number; z: number; s: number; rx: number; ry: number; light: number; narrow: number; hud: number; narrowY: number; still: number; focus: number; aperture: number };
type SceneDef = Pose & { shape: FormationName };

const pose = (shape: FormationName, p: Partial<Pose> = {}): SceneDef =>
  ({ shape, x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, light: 1, narrow: 1, hud: 1, narrowY: 1.24, still: 0, focus: 0, aperture: 0.009, ...p });

/** Roteiro: cada elemento com `data-scene="nome"` na página é um quadro-chave. */
export const SCENES = {
  hero: pose('logo', { x: 0.5, s: 1.22 }),
  // Posição e escala destas duas vêm de alignToFilm: elas coincidem com o vídeo.
  stage: pose('logo', { ry: -0.2, hud: 0, still: 1 }),
  core: pose('sheep', { hud: 0, still: 1 }),
  system: pose('system', { x: 0.46, ry: -0.5, rx: 0.12 }),
  phone: pose('phone', { x: -0.46, ry: 0.5, rx: 0.08, narrow: 0.88, narrowY: 1.12 }),
  browser: pose('browser', { x: 0.46, ry: -0.45, rx: 0.12 }),
  agent: pose('agent', { x: -0.46, ry: 0.5, rx: 0.1 }),
  tunnelIn: pose('tunnel', { z: -4, light: 0.3, hud: 0, aperture: 0.02 }),
  tunnelOut: pose('tunnel', { z: 7, ry: 0.12, light: 0.3, hud: 0 }),
  rocket: pose('rocket', { x: 0.52, y: 0.08, s: 0.98, ry: -0.4, rx: 0.2, narrow: 0.9 }),
  liftoff: pose('liftoff', { y: 0.1, s: 1.5, ry: 0.35, rx: 0.2, light: 0.16, hud: 0 }),
  sheep: pose('sheep', { x: -0.5, y: -0.85, s: 0.68, ry: 0.35 }),
  finale: pose('logo', { x: 0.48, s: 1.25 }),
} satisfies Record<string, SceneDef>;

/** Altura da peça no primeiro e no último quadro do vídeo (fração da altura da imagem) e nas partículas. */
const FILM = { stage: { at: 0, inFilm: 0.812, inScene: 2.204 }, core: { at: 1, inFilm: 0.782, inScene: 2.318 } } as const;

export type SceneName = keyof typeof SCENES;
type Key = { at: number; def: SceneDef };

/** Cores em sRGB puro, para o areia da tela ser exatamente o da marca. */
const rgb = (hex: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const SAND = rgb('#ffcc99');
const NIGHT = rgb('#080028');
const HOLOGRAM = rgb('#5fd4ff');
const INDIGO = rgb('#4a22d4');
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

const blend = {
  transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending,
  blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
} as const;

export class BrandScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.1, 60);
  private group = new Group();
  private rings = new Group();
  private shapes: Record<FormationName, { points: BufferAttribute; light: BufferAttribute }>;
  private geometries: BufferGeometry[] = [];
  private materials: ShaderMaterial[] = [];
  private ringPlane?: PlaneGeometry;
  private spin = 0;
  private uniforms = {
    uProgress: { value: 0 }, uMorph: { value: 0 }, uTime: { value: 0 }, uCalm: { value: 0 }, uBurst: { value: 0 },
    uPush: { value: 0 }, uLight: { value: 1 }, uPixels: { value: 1 }, uPointer: { value: new Vector3() },
    uInk: { value: SAND.clone() }, uEnergy: { value: HOLOGRAM.clone() }, uSand: { value: 0 },
    uSpin: { value: 0 }, uActive: { value: 0 }, uFocus: { value: 9 }, uAperture: { value: 0 }, uTravel: { value: 0 }, uAlpha: { value: 0 },
  };
  private keys: Key[] = [];
  private pointer = new Vector2(0, 0);
  private look = new Vector2(0, 0);
  private touch = 0;
  private burst = 0;
  private frame = 0;
  private started = 0;
  private last = 0;
  private scrollY = 0;
  private width = 1;
  private narrow = false;
  /** Fração da resolução cheia; cai sozinha em máquinas que não acompanham. */
  private quality = 1;
  private pace = 16;
  private intro: boolean;
  private observer: ResizeObserver;
  private abort = new AbortController();

  constructor(private canvas: HTMLCanvasElement, private calm: boolean) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.uniforms.uCalm.value = calm ? 1 : 0;

    const count = window.innerWidth < 768 ? 9000 : 18000;
    const formations = createFormations(count);
    this.shapes = Object.fromEntries(
      Object.entries(formations).map(([name, f]) => [
        name,
        { points: new BufferAttribute(f.points, 3), light: new BufferAttribute(f.light, 1) },
      ])
    ) as typeof this.shapes;

    this.createRings();
    this.createSwarm(count);
    this.createMotes();
    this.scene.add(this.rings, this.group);
    this.camera.position.z = 9;

    this.scrollY = window.scrollY;
    this.intro = !calm && this.scrollY < window.innerHeight * 0.5;

    const { signal } = this.abort;
    window.addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
      if (e.pointerType === 'mouse') this.touch = 1;
    }, { signal, passive: true });
    window.addEventListener('pointerdown', (e) => {
      const el = e.target as Element;
      if (!calm && !el.closest('a, button, input, summary, iframe, dialog')) this.burst = 1;
    }, { signal, passive: true });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()), { signal });
    canvas.addEventListener('webglcontextlost', () => this.stop(), { signal });

    this.observer = new ResizeObserver(() => this.measure());
    this.observer.observe(document.body);
    this.observer.observe(canvas);
    this.measure();
    this.start();
  }

  private createSwarm(count: number) {
    const seeds = new Float32Array(count * 4);
    const order = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996;
      const u = ((i * 0.754877) % 1) * 2 - 1;
      const s = Math.sqrt(1 - u * u);
      seeds.set([Math.cos(a) * s, u, Math.sin(a) * s, (i * 0.618034) % 1], i * 4);
      order[i] = i / count;
    }
    const swarm = new BufferGeometry();
    swarm.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    swarm.setAttribute('aOrder', new BufferAttribute(order, 1));

    // Conexões: ligam vizinhas do mesmo traço e só aparecem durante o voo.
    const links = swarm.clone();
    const pairs: number[] = [];
    for (let i = 0; i + 17 < count; i += 10) pairs.push(i, i + 17);
    links.setIndex(pairs);

    const material = (defines: Record<string, string>) =>
      new ShaderMaterial({ ...blend, defines, uniforms: this.uniforms, vertexShader: swarmVertex, fragmentShader: swarmFragment });
    this.geometries.push(swarm, links);
    const objects = [new LineSegments(links, material({ LINKS: '' })), new Points(swarm, material({}))];
    for (const o of objects) {
      o.frustumCulled = false;
      this.materials.push(o.material as ShaderMaterial);
      this.group.add(o);
    }
    this.morph('logo', 'logo');
  }

  /** Troca origem e destino das partículas; os dados já estão na placa de vídeo. */
  private morph(from: FormationName, to: FormationName) {
    for (const g of this.geometries.slice(0, 2)) {
      if (g.getAttribute('aFrom') !== this.shapes[from].points) {
        g.setAttribute('position', this.shapes[from].points);
        g.setAttribute('aFrom', this.shapes[from].points);
        g.setAttribute('aFromLight', this.shapes[from].light);
      }
      if (g.getAttribute('aTo') !== this.shapes[to].points) {
        g.setAttribute('aTo', this.shapes[to].points);
        g.setAttribute('aToLight', this.shapes[to].light);
      }
    }
  }

  private createMotes() {
    const n = 130;
    const xyz = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) xyz.set([((i * 0.7548) % 1) * 13 - 6.5, ((i * 0.5698) % 1) * 7, ((i * 0.3247) % 1) * 9 - 3], i * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(xyz, 3));
    const material = new ShaderMaterial({ ...blend, uniforms: this.uniforms, vertexShader: moteVertex, fragmentShader: moteFragment });
    const motes = new Points(geometry, material);
    motes.frustumCulled = false;
    this.geometries.push(geometry);
    this.materials.push(material);
    this.scene.add(motes);
  }

  /** Dois painéis de anéis em profundidades diferentes, para o cursor criar paralaxe. */
  private createRings() {
    const plane = new PlaneGeometry(2, 2);
    [0, 1].forEach((layer) => {
      const material = new ShaderMaterial({
        ...blend, uniforms: { ...this.uniforms, uLayer: { value: layer } }, vertexShader: hudVertex, fragmentShader: hudFragment,
      });
      const ring = new Mesh(plane, material);
      ring.position.z = layer ? -0.12 : -0.42;
      ring.scale.setScalar(layer ? 0.94 : 1.12);
      this.materials.push(material);
      this.rings.add(ring);
    });
    this.ringPlane = plane;
  }

  /** Lê da página onde cada cena acontece. */
  private measure() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.75 : 2) * this.quality);
    this.renderer.setSize(w, h, false);
    this.uniforms.uPixels.value = this.renderer.domElement.height / (2 * Math.tan(MathUtils.degToRad(15)));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.width = 2 * this.camera.position.z * Math.tan(MathUtils.degToRad(15)) * this.camera.aspect;
    this.narrow = w < 1024;

    this.alignToFilm(h);

    this.keys = [...document.querySelectorAll<HTMLElement>('[data-scene]')]
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { at: Math.max(0, r.top + window.scrollY + r.height / 2 - h / 2), def: SCENES[el.dataset.scene as SceneName] };
      })
      .filter((k) => k.def)
      .sort((a, b) => a.at - b.at);
  }

  /** Põe as partículas exatamente sobre a peça filmada, em qualquer proporção de tela. */
  private alignToFilm(h: number) {
    const film = document.querySelector<HTMLElement>('[data-film]');
    if (!film?.clientHeight) return;
    const { clientWidth: cw, clientHeight: ch } = film;
    const unit = (2 * this.camera.position.z * Math.tan(MathUtils.degToRad(15))) / h; // mundo por pixel
    const fit = this.fit(1);
    for (const name of ['stage', 'core'] as const) {
      const { at, inFilm, inScene } = FILM[name];
      // Só a altura da imagem importa: a versão do celular é a mesma imagem com as laterais cortadas.
      const { k, dy } = filmFrame(cw, ch, cw < ch ? 768 : 1280, 720, at);
      const y = (h / 2 - (ch / 2 + dy)) * unit;
      Object.assign(SCENES[name], { s: (720 * k * inFilm * unit) / inScene / fit, y: this.narrow ? 0 : y, narrowY: y });
    }
  }

  private fit(narrow: number) {
    return this.narrow ? Math.min(0.8, this.width / 4.5) * narrow : Math.min(1.12, this.width / 7.4);
  }

  private start() {
    if (this.frame) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      const gap = now - this.last;
      this.started += Math.min(0.25, gap / 1000);
      this.last = now;
      this.render(dt);
      this.adapt(gap);
    };
    this.frame = requestAnimationFrame(loop);
  }

  /** Troca nitidez por fluidez quando os quadros demoram mais de 24 ms em média. */
  private adapt(ms: number) {
    if (ms > 250) return; // aba em segundo plano ou travada, não é a placa de vídeo
    this.pace += (ms - this.pace) * 0.04;
    if (this.pace > 24 && this.quality > 0.65) {
      this.quality -= 0.2;
      this.pace = 16;
      this.measure();
    }
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** Cena de origem, cena de destino e progresso (0 a 1) neste instante. */
  private current(): [SceneDef, SceneDef, number] {
    // Quem já rolou até a cena filmada não vê mais a entrada.
    if (this.scrollY > window.innerHeight * 1.05) this.intro = false;
    if (this.intro) {
      // Entrada: as partículas chegam, formam a ovelha e depois constroem a casa em volta dela.
      const sheep = pose('sheep', { x: 0.5, s: 0.95 });
      const t = this.started;
      if (t < 1.5) return [pose('scatter', { x: 0.5 }), sheep, clamp01(t / 1.4)];
      if (t < 3.3) return [sheep, SCENES.hero, clamp01((t - 1.7) / 1.6)];
      this.intro = false;
    }
    const { keys, scrollY: y } = this;
    if (!keys.length) return [SCENES.hero, SCENES.hero, 0];
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].at <= y) i++;
    const a = keys[i];
    const b = keys[i + 1] ?? a;
    const u = b.at > a.at ? (y - a.at) / (b.at - a.at) : 0;
    // No celular a logo divide a tela com o título: começa a se abrir assim que a página rola.
    const rest = this.narrow && a.def === SCENES.hero ? 0 : 0.2;
    // Entre dois túneis a viagem é contínua; nas demais, a forma descansa antes de se desfazer.
    return [a.def, b.def, a.def.shape === b.def.shape ? clamp01(u) : clamp01((u - rest) / 0.6)];
  }

  private render(dt: number) {
    const ease = (k: number) => 1 - Math.exp(-dt * k);
    const before = this.scrollY;
    this.scrollY += (window.scrollY - this.scrollY) * (this.calm ? 1 : ease(9));
    this.look.lerp(this.pointer, ease(4));
    this.touch *= Math.exp(-dt * 1.4);
    this.burst *= Math.exp(-dt * 2.2);

    const sand = document.documentElement.dataset.theme === 'sand';
    const u = this.uniforms;
    u.uInk.value.lerp(sand ? NIGHT : SAND, ease(5));
    u.uEnergy.value.lerp(sand ? INDIGO : HOLOGRAM, ease(5));
    u.uSand.value += ((sand ? 1 : 0) - u.uSand.value) * ease(5);

    const [from, to, raw] = this.current();
    const same = from.shape === to.shape;
    this.morph(from.shape, to.shape);
    const t = same ? raw : smooth(raw);
    const mix = (k: keyof Pose) => from[k] + (to[k] - from[k]) * t;

    // Pose
    const fit = this.fit(mix('narrow'));
    const idle = this.calm ? 0 : 1;
    const sway = idle * (1 - mix('still'));
    const flight = same ? 0 : Math.sin(Math.PI * t) * idle;
    this.group.position.set(
      this.narrow ? 0 : (mix('x') * this.width) / 2,
      this.narrow ? mix('narrowY') + mix('y') * 0.15 : mix('y') + Math.sin(this.started * 0.7) * 0.035 * sway,
      mix('z')
    );
    this.group.scale.setScalar(mix('s') * fit);
    this.group.rotation.set(
      mix('rx') - this.look.y * 0.1 * sway,
      mix('ry') + this.look.x * 0.16 * sway + flight * 0.35,
      0
    );
    this.group.updateMatrixWorld();

    // Ponteiro no espaço da peça
    ray.setFromCamera(this.look, this.camera);
    plane.normal.set(0, 0, 1);
    plane.constant = -this.group.position.z;
    const hit = ray.ray.intersectPlane(plane, hitPoint);
    if (hit) this.group.worldToLocal(hit);
    const push = hit ? this.touch * idle : 0;

    if (hit) u.uPointer.value.copy(hit);
    u.uPush.value = push;
    u.uProgress.value = raw;
    u.uMorph.value = same ? 0 : 1;
    u.uTime.value = this.calm ? 0 : this.started;
    u.uBurst.value = this.burst;
    // No celular, os contatos do fim da página passam sobre a logo: ela recua para o texto ser lido.
    const last = this.keys[this.keys.length - 1]?.at ?? 0;
    const recede = this.narrow ? 1 - clamp01((this.scrollY - last) / (window.innerHeight * 0.25)) * 0.88 : 1;
    u.uLight.value = mix('light') * recede;
    u.uFocus.value = Math.max(4, this.camera.position.z - this.group.position.z - mix('focus'));
    u.uAperture.value = mix('aperture') + flight * 0.012;
    u.uTravel.value = this.scrollY * 0.0016;

    // Os anéis giram com o tempo e aceleram com a rolagem.
    this.spin += (dt * 0.6 + (this.scrollY - before) * 0.0022) * idle;
    u.uSpin.value = this.spin;
    u.uActive.value = same ? 0 : Math.sin(Math.PI * raw);
    u.uAlpha.value = mix('hud') * (this.narrow ? 0.5 : 0.62) * (1 + flight * 0.6) * recede;
    this.rings.visible = u.uAlpha.value > 0.01;
    this.rings.position.copy(this.group.position);
    this.rings.scale.setScalar(2.12 * fit);
    this.rings.rotation.set(mix('rx') * 0.5 - this.look.y * 0.2 * idle, mix('ry') * 0.5 + this.look.x * 0.28 * idle, 0);

    if (document.documentElement.dataset.covered === undefined) this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.abort.abort();
    this.observer.disconnect();
    for (const g of [...this.geometries, this.ringPlane]) g?.dispose();
    for (const m of this.materials) m.dispose();
    this.renderer.dispose();
  }
}

/* Objetos reaproveitados a cada quadro, para não gerar lixo na memória */
const hitPoint = new Vector3();
const ray = new Raycaster();
const plane = new Plane();
