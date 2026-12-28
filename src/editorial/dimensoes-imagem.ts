export const limiteDePixels = 40_000_000;

// Antecipar a recusa quando o cabeçalho identifica a superfície. O decodificador
// continua responsável por validar a imagem, inclusive formatos com metadados opcionais.
export function excedeDimensoes(bytes: string, tipo: string | undefined) {
  const byte = (i: number) => bytes.charCodeAt(i);
  const inteiro = (i: number, n: number, littleEndian = false) => {
    let valor = 0;
    for (let j = 0; j < n; j++) valor = valor * 256 + byte(i + (littleEndian ? n - 1 - j : j));
    return valor;
  };
  if (tipo === 'png' && bytes.slice(12, 16) === 'IHDR') {
    return inteiro(16, 4) * inteiro(20, 4) > limiteDePixels;
  }
  if (tipo === 'jpeg') {
    // Segmentos APP e tabelas podem preceder o primeiro cabeçalho de quadro.
    let i = 2;
    while (i < bytes.length && byte(i++) === 255) {
      while (byte(i) === 255) i++;
      const marcador = byte(i++);
      if (marcador === 0xda || marcador === 0xd9) break;
      const tamanho = inteiro(i, 2);
      if (tamanho < 2 || i + tamanho > bytes.length) break;
      if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
        return inteiro(i + 3, 2) * inteiro(i + 5, 2) > limiteDePixels;
      }
      i += tamanho;
    }
  }
  if (tipo === 'webp') {
    const quadro = bytes.slice(12, 16);
    if (quadro === 'VP8X') {
      return (1 + inteiro(24, 3, true)) * (1 + inteiro(27, 3, true)) > limiteDePixels;
    }
    if (quadro === 'VP8 ' && bytes.slice(23, 26) === '\x9d\x01\x2a') {
      return (inteiro(26, 2, true) & 0x3fff) * (inteiro(28, 2, true) & 0x3fff) > limiteDePixels;
    }
    if (quadro === 'VP8L' && byte(20) === 0x2f) {
      const campos = inteiro(21, 4, true);
      return (1 + (campos & 0x3fff)) * (1 + ((campos >>> 14) & 0x3fff)) > limiteDePixels;
    }
  }
  if (tipo === 'avif') {
    // ispe está em meta/iprp/ipco. Não procurar assinaturas dentro do payload.
    const caixas = (inicio: number, fim: number, nivel: number): boolean => {
      for (let i = inicio; i + 8 <= fim;) {
        const tamanho = inteiro(i, 4);
        if (tamanho < 8 || i + tamanho > fim) break;
        const nome = bytes.slice(i + 4, i + 8);
        if (nivel === 3 && nome === 'ispe' && tamanho >= 20 &&
          inteiro(i + 12, 4) * inteiro(i + 16, 4) > limiteDePixels) return true;
        if (nome === ['meta', 'iprp', 'ipco'][nivel] &&
          caixas(i + (nivel === 0 ? 12 : 8), i + tamanho, nivel + 1)) return true;
        i += tamanho;
      }
      return false;
    };
    return caixas(0, bytes.length, 0);
  }
  return false;
}
