// Un fil auxiliaire de TinyASR : le même binaire WebAssembly que le fil du moteur, sur la même mémoire partagée, avec
// sa pile et son stockage local à lui. Il prend sa part de chaque étape parallèle que le fil du moteur annonce dans
// le bloc de contrôle (parallelFor, dans tinyasr.ts), puis dort jusqu'à la suivante.
// Protocole de la démo d'origine (vendor/tinyasr/web/index.html), qui charge ce code depuis une URL « blob: » ; il est
// ici un fichier du site, pour que la politique de sécurité de la page n'ait pas à autoriser les workers « blob: ».
// Comme ce code d'origine, il n'importe aucun module à l'exécution : dans WebKit, quand l'isolation de la page vient
// du service worker (GitHub Pages), l'import d'un worker ouvert par un autre worker arrive sans l'en-tête COEP et est
// refusé. Les constantes de tinyasr_shared.ts lui viennent donc dans son message de démarrage.
import type { CONTROL } from "./tinyasr_shared.ts";

/** Ce que le fil du moteur envoie à un auxiliaire pour qu'il démarre. */
export interface ThreadStart {
  module: WebAssembly.Module;
  memory: WebAssembly.Memory;
  control: Int32Array<SharedArrayBuffer>;
  /** les cases du bloc de contrôle, et les tours d'attente active avant de dormir */
  layout: typeof CONTROL;
  spin: number;
  /** le sommet de la pile de ce fil et l'adresse de son stockage local, alloués par le fil du moteur */
  stackTop: number;
  tls: number;
}

/** Ce que le binaire à plusieurs fils exporte pour un fil auxiliaire. */
interface ThreadExports {
  __stack_pointer: WebAssembly.Global;
  __wasm_init_tls(address: number): void;
  tinyasr_web_task(task: number, context: number, index: number): void;
}

const scope = self as unknown as { onmessage: ((event: MessageEvent<ThreadStart>) => void) | null; postMessage(message: unknown): void };

scope.onmessage = ({ data }) => {
  const exports = new WebAssembly.Instance(data.module, {
    env: {
      memory: data.memory,
      now: () => performance.now() / 1000,
      parallel_for: () => { throw new Error("étape parallèle lancée depuis un fil auxiliaire"); },
    },
  }).exports as unknown as ThreadExports;
  exports.__stack_pointer.value = data.stackTop;
  exports.__wasm_init_tls(data.tls);
  scope.postMessage("prêt");
  const { control, layout, spin } = data;
  // ce fil ne rend plus la main : il n'attend plus de message, seulement des étapes ; le fil du moteur l'arrête
  for (let seen = 0; ; ) {
    for (let turn = 0; Atomics.load(control, layout.step) === seen; turn++) {
      if (turn > spin) Atomics.wait(control, layout.step, seen);
    }
    seen = Atomics.load(control, layout.step);
    const count = control[layout.count], task = control[layout.task], context = control[layout.context];
    while (!Atomics.load(control, layout.failed)) {
      const index = Atomics.add(control, layout.next, 1);
      if (index >= count) break;
      try {
        exports.tinyasr_web_task(task, context, index);
      } catch (error) {
        // mémoire épuisée, le plus souvent : le dire au fil du moteur, qui sinon attendrait cette étape sans fin
        Atomics.store(control, layout.failed, 1);
        console.error("TinyASR : une tâche a échoué dans un fil auxiliaire.", error);
      }
    }
    // rendre compte même après un échec : le fil du moteur n'attend jamais un fil qui ne répondra plus
    Atomics.add(control, layout.done, 1);
    Atomics.notify(control, layout.done);
  }
};
