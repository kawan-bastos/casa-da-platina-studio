export type Posicao = { x: number; y: number };
export type Tamanho = { largura: number; altura: number };
export type Camera = Posicao & { escala: number };

export function dimensoes(largura: unknown, altura: unknown): Tamanho | undefined {
  if (typeof largura === 'number' && Number.isSafeInteger(largura) && largura > 0 &&
    typeof altura === 'number' && Number.isSafeInteger(altura) && altura > 0) return { largura, altura };
}

export function dentro(imagem: Tamanho, x: unknown, y: unknown) {
  return typeof x === 'number' && typeof y === 'number' &&
    x >= 0 && x <= imagem.largura && y >= 0 && y <= imagem.altura;
}

export function enquadrar(painel: Tamanho, imagem: Tamanho, zoom = 1, foco?: Posicao): Camera {
  const escala = zoom * Math.min(painel.largura / imagem.largura, painel.altura / imagem.altura);
  return {
    escala,
    x: painel.largura / 2 - (foco?.x ?? imagem.largura / 2) * escala,
    y: painel.altura / 2 - (foco?.y ?? imagem.altura / 2) * escala,
  };
}

export function projetar(camera: Camera, ponto: Posicao): Posicao {
  return { x: camera.x + ponto.x * camera.escala, y: camera.y + ponto.y * camera.escala };
}

export function inverter(camera: Camera, ponteiro: Posicao): Posicao {
  return { x: (ponteiro.x - camera.x) / camera.escala, y: (ponteiro.y - camera.y) / camera.escala };
}

export function posicionar(camera: Camera, imagem: Tamanho, ponteiro: Posicao) {
  const limite = projetar(camera, { x: imagem.largura, y: imagem.altura });
  if (camera.escala <= 0 || ponteiro.x < camera.x || ponteiro.y < camera.y ||
    ponteiro.x > limite.x || ponteiro.y > limite.y) return;
  const { x, y } = inverter(camera, ponteiro);
  // A divisão inversa pode ultrapassar a borda por uma fração de ULP.
  return { x: Math.min(x, imagem.largura), y: Math.min(y, imagem.altura) };
}

export function aproximar(camera: Camera, ancora: Posicao, escala: number): Camera {
  const ponto = inverter(camera, ancora);
  return { escala, x: ancora.x - ponto.x * escala, y: ancora.y - ponto.y * escala };
}
export function amostraVisivel<T>(pontos: T[], limite: number, selecionado?: T) {
  const amostra = pontos.slice(0, limite);
  if (selecionado !== undefined && !amostra.includes(selecionado)) amostra.push(selecionado);
  return amostra;
}
