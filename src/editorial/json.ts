type NumeroBruto = ObjetoJson & Readonly<{ rawJSON: string }>;
export type Json = null | boolean | string | number | Json[] | ObjetoJson;
export type ObjetoJson = { [chave: string]: Json };

// A origem numérica do parser evita arredondar campos desconhecidos na ida e volta.
const motor = JSON as typeof JSON & {
  rawJSON(texto: string): NumeroBruto;
  isRawJSON(valor: unknown): valor is NumeroBruto;
};
const parseComOrigem = JSON.parse as (texto: string, reviver: (
  chave: string, valor: Json, contexto: { source?: string },
) => Json) => Json;

function decimal(texto: string) {
  const [mantissa, expoente = '0'] = texto.toLowerCase().split('e');
  const casas = mantissa.split('.')[1]?.length ?? 0;
  const digitos = mantissa.replace(/[-.]/g, '').replace(/^0+/, '');
  if (!digitos) return '0';
  const significativos = digitos.replace(/0+$/, '');
  const ordem = Number(expoente) - casas + digitos.length - significativos.length;
  return `${mantissa.startsWith('-') ? '-' : ''}${significativos}e${ordem}`;
}

export function lerJson(texto: string): Json {
  if (!motor.rawJSON || !motor.isRawJSON) {
    throw new Error('Atualize o Microsoft Edge WebView2 para ler arquivos com preservação numérica.');
  }
  try {
    return parseComOrigem(texto.replace(/^\uFEFF/, ''), (_, valor, contexto) => {
      if (typeof valor !== 'number') return valor;
      if (!contexto?.source) throw new Error();
      return !Number.isFinite(valor) || decimal(contexto.source) !== decimal(String(valor))
        ? motor.rawJSON(contexto.source) : valor;
    });
  } catch (erro) {
    if (erro instanceof RangeError) throw new Error('O JSON excede o limite de aninhamento do Studio.');
    throw new Error('O arquivo não contém JSON válido.');
  }
}

// JSON.parse conserva apenas a última propriedade. Confira as chaves do texto já validado.
export function lerSemRepeticoes(conteudo: string) {
  const valor = lerJson(conteudo);
  const pilha: Set<string>[] = [];
  for (const token of conteudo.matchAll(/"(?:[^"\\]|\\.)*"|[{}]/g)) {
    if (token[0] === '{') pilha.push(new Set());
    else if (token[0] === '}') pilha.pop();
    else if (/^\s*:/.test(conteudo.slice(token.index + token[0].length))) {
      const chave = JSON.parse(token[0]) as string;
      const vistas = pilha.at(-1)!;
      if (vistas.has(chave)) throw new Error('Propriedade JSON repetida · ' + chave);
      vistas.add(chave);
    }
  }
  return valor;
}

export function objeto(valor: unknown): valor is ObjetoJson {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor) && !motor.isRawJSON?.(valor);
}

export function escreverJson(valor: Json, indentacao = 0) {
  return JSON.stringify(valor, (_, item: unknown) => Object.is(item, -0) ? motor.rawJSON('-0') : item, indentacao) + '\n';
}

export function jsonEquivalente(a: Json, b: Json): boolean {
  if (Object.is(a, b)) return true;
  if (motor.isRawJSON(a) && motor.isRawJSON(b)) return a.rawJSON === b.rawJSON;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => jsonEquivalente(item, b[i]));
  }
  return objeto(a) && objeto(b) && Object.keys(a).length === Object.keys(b).length
    && Object.keys(a).every((chave) => Object.hasOwn(b, chave) && jsonEquivalente(a[chave], b[chave]));
}
