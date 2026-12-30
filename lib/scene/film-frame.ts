/** Onde a cena filmada fica na tela. O vídeo e as partículas usam esta mesma conta para se sobrepor. */

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const ease = (t: number) => t * t * (3 - 2 * t);

/** `at` vai de 0 (logo fechada) a 1 (cordeiro). Devolve a escala da imagem e o deslocamento do centro, em pixels da tela. */
export function filmFrame(cw: number, ch: number, iw: number, ih: number, at: number) {
  const kw = cw / iw;
  const kh = ch / ih;
  const fit = Math.min(kw, kh);
  const tall = cw < ch;
  const dive = ease(clamp01((at - 0.58) / 0.2));
  const land = ease(clamp01((at - 0.91) / 0.09));
  // Longe, a peça cabe inteira e sobra espaço para a frase; no mergulho a imagem toma a tela;
  // no fim, o cordeiro inteiro cabe abaixo do menu, por mais larga que seja a janela.
  const far = tall ? fit : fit * 0.86;
  const cover = Math.max(kw, kh);
  const close = tall ? Math.min(kw * 1.2, kh) : cover + (Math.min(cover, kh) - cover) * land;
  return { k: far + (close - far) * dive, dy: ch * (tall ? -0.07 : -0.025 + 0.06 * dive) };
}
