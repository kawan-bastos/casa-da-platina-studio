import { lerEntradaDoCatalogo } from '../contrato-dos-guias/catalogo.ts';
import { problema, type ProblemaDoContrato } from '../contrato-dos-guias/diagnosticos.ts';
import { validarFichaOficial } from '../contrato-dos-guias/ficha.ts';
import { validarMapaOficial } from '../contrato-dos-guias/mapa.ts';
import { empacotarConteudoOficial, limitesDoConteudoOficial, serializarConteudoOficial, validarPublicacaoDeGuia, type PublicacaoDeGuia } from '../contrato-dos-guias/publicacao.ts';
import { conferirRevisaoDeGuia } from '../contrato-dos-guias/revisao.ts';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { destino, indexarMidias, percorrer, projetarMidias, type Midia } from './biblioteca.ts';
import { compararConteudo, type Alteracao } from './comparacao.ts';
import { criterios } from './conferencia.ts';
import { fichaDe, itens, texto } from './editores.ts';
import { conferirEnvelopes, fonteEditorial } from './intercambio.ts';
import { jsonEquivalente, type Json } from './json.ts';
import { editorDoCaminho, valorNoCaminho } from './navegacao.ts';
import { revisaoDoContrato, type DadosDoGuia, type ProjetoDeGuia } from './projeto.ts';
import { avaliarMarcador, indexarMarcadores } from './lote-marcadores.ts';
import { idMapa } from './mapas.ts';

export type Diagnostico = {
  nivel: 'Erro' | 'Aviso' | 'Informação';
  origem: string;
  mensagem: string;
  caminho?: string;
  codigo?: ProblemaDoContrato['codigo'];
  midia?: Midia;
  confirmarUrl?: boolean;
};

function lerEstrutura(dados: DadosDoGuia) {
  const entrada = lerEntradaDoCatalogo(dados.catalogo);
  const ficha = validarFichaOficial(dados.guia);
  const mapa = dados.mapa && validarMapaOficial(dados.mapa);
  const erros = [
    conferirEnvelopes(dados),
    !ficha.valido ? ficha.problema : undefined,
    mapa && !mapa.valido ? mapa.problema : undefined,
    !entrada?.ficha && dados.catalogo ? problema('/catalogo', 'campo_invalido', 'Complete os campos exigidos na entrada do catálogo.') : undefined,
  ].filter((erro): erro is ProblemaDoContrato => !!erro);
  const publicacao: PublicacaoDeGuia | undefined = !erros.length && entrada?.ficha && ficha.valido && (!entrada.mapa || mapa?.valido)
    ? { entrada, ficha: ficha.dados, mapa: mapa?.valido ? mapa.dados : undefined } : undefined;
  return { erros, publicacao };
}

function conferirReferencia(atual: PublicacaoDeGuia, rascunho: DadosDoGuia, original: DadosDoGuia) {
  const anterior = lerEstrutura(original).publicacao;
  if (!anterior) return [problema('/referencia', 'referencia_invalida', 'A revisão importada está incompleta ou inválida. Confira os arquivos de origem.')];
  const erros: ProblemaDoContrato[] = [];
  const identidade = conferirRevisaoDeGuia(atual, anterior);
  if (identidade) erros.push(identidade);
  const { id, versao, mapa } = anterior.entrada;
  function mudou(a: DadosDoGuia['guia'], b: DadosDoGuia['guia'], revisao: string) {
    return !jsonEquivalente(empacotarConteudoOficial(a, id, revisao) as Json, empacotarConteudoOficial(b, id, revisao) as Json);
  }
  if (atual.entrada.versao === versao && mudou(rascunho.guia, original.guia, versao)) {
    erros.push(problema('/catalogo/versao', 'versao_invalida', 'Incremente a versão do guia após alterar seu conteúdo.'));
  }
  if (mapa && mapa.versao === atual.entrada.mapa?.versao && rascunho.mapa && original.mapa
    && mudou(rascunho.mapa, original.mapa, mapa.versao)) {
    erros.push(problema('/catalogo/mapa/versao', 'versao_invalida', 'Incremente a versão do mapa após alterar seu conteúdo.'));
  }
  return erros;
}

function estruturaInvalida(dados: DadosDoGuia, erro: ProblemaDoContrato) {
  if (erro.codigo !== 'campo_invalido') return true;
  if (erro.caminho === '/catalogo') return false;
  const valor = valorNoCaminho(dados, erro.caminho);
  if (valor === undefined || typeof valor === 'string' && !valor.trim()) return false;
  if (Array.isArray(valor)) return valor.length > 0 && !valor.some(v => typeof v === 'string' && !v.trim());
  return true;
}

export function conferirMidias(projeto: ProjetoDeGuia, dados: DadosDoGuia, indice: Midia[]) {
  const diagnosticos: Diagnostico[] = [];
  const arquivos: { caminho: string; nome: string; dados: string }[] = [];
  const destinos = new Set<string>();
  const imagens = new Set<string>();
  const confirmadas = new Set(projeto.urlsConfirmadas);
  const usadas = indice.filter(m => m.usos.length);
  for (const midia of usadas) {
    const caminho = midia.usos[0].caminho;
    const erro = (mensagem: string) => diagnosticos.push({ nivel: 'Erro', origem: 'Mídias', caminho, midia, mensagem });
    if (midia.invalida) erro(midia.video ? 'Confira o vídeo e os tempos da etapa.' : 'Substitua a imagem ausente ou inválida.');
    if (midia.local) {
      const alvo = destino(projeto, midia.local);
      if (!alvo?.pronto || !ehMidiaDeGuiaOficial(alvo.url)) erro('Prepare o destino desta imagem para o guia atual.');
      else if (midia.colisao || destinos.has(alvo.caminho)) erro('O destino coincide com outra referência. Resolva a colisão na biblioteca.');
      else {
        destinos.add(alvo.caminho);
        arquivos.push({ caminho: alvo.caminho, nome: alvo.caminho.split('/').pop()!, dados: midia.local.dados });
      }
      if (imagens.has(midia.local.dados)) diagnosticos.push({ nivel: 'Aviso', origem: 'Mídias', midia, caminho,
        mensagem: 'Outra imagem local em uso tem os mesmos bytes. Confira as associações.' });
      imagens.add(midia.local.dados);
    } else if (!midia.video && !midia.invalida && !midia.importada && !confirmadas.has(midia.referencia)) {
      diagnosticos.push({ nivel: 'Erro', origem: 'Mídias', caminho, midia, confirmarUrl: true,
        mensagem: 'Confirme a disponibilidade desta nova URL no inventário da Publicação ou use um arquivo local.' });
    }
    if (midia.usos.length > 1) diagnosticos.push({ nivel: 'Informação', origem: 'Mídias', midia, caminho,
      mensagem: 'A mesma referência aparece em ' + midia.usos.length + ' campos.' });
  }
  const caminhos = new Set(usadas.flatMap(m => m.usos.map(u => u.caminho)));
  const referencias = new Map(usadas.map(m => [m.referencia, m]));
  percorrer(dados, (valor, caminho) => {
    if (typeof valor !== 'string') return;
    const ref = valor.trim();
    if (/(?:^|[\s"'(])(?:studio:|blob:|data:|file:|[a-z]:[\\/]|\\\\|\/(?:home|Users|tmp|var)\/)/i.test(ref)
      || /;base64,/i.test(ref) || /^(?:iVBORw0KGgo|\/9j\/|UklGR|[a-z0-9+/]{6}Z0eX)[a-z0-9+/=]*$/i.test(ref)) {
      const midia = referencias.get(valor);
      diagnosticos.push({ nivel: 'Erro', origem: 'Mídias', caminho, midia,
        mensagem: 'Remova a referência local, temporária ou incorporada antes de exportar.' });
    } else if (!caminhos.has(caminho) && /\/(?:imagem|icone|capa|arte|foto|url|endereco)$/i.test(caminho)
      && ref && !/^https:\/\//i.test(ref)) {
      diagnosticos.push({ nivel: 'Erro', origem: 'Mídias', caminho, mensagem: 'Confira o endereço do arquivo. Use uma referência pública válida.' });
    }
  });
  if (arquivos.length) diagnosticos.push({ nivel: 'Informação', origem: 'Mídias',
    mensagem: 'Os arquivos locais acompanham a contribuição. As URLs do Pages dependem do envio, da aprovação e da publicação.' });
  if (usadas.some(m => !m.local)) diagnosticos.push({ nivel: 'Aviso', origem: 'Mídias',
    mensagem: 'O Studio confere o formato das referências. A disponibilidade remota precisa de conferência humana.' });
  return { arquivos, diagnosticos, usadas };
}

export type DiagnosticoDoProjeto = {
  estado: 'rascunho' | 'invalido' | 'estrutural' | 'publicavel';
  pendencias: string[];
  estrutural?: ProblemaDoContrato;
  publicacao?: ProblemaDoContrato;
  diagnosticos: Diagnostico[];
  alteracoes: Alteracao[];
  dados: DadosDoGuia;
  midias: ReturnType<typeof conferirMidias>;
  compatibilidade: string;
  revisado: boolean;
};

export function diagnosticarProjeto(projeto: ProjetoDeGuia, indice = indexarMidias(projeto, true)): DiagnosticoDoProjeto {
  const { original } = projeto;
  const projetado = projetarMidias(projeto, true);
  const estrutura = lerEstrutura(projetado);
  const dados = {
    ...projetado,
    guia: fonteEditorial(projetado.guia),
    mapa: projetado.mapa && fonteEditorial(projetado.mapa),
  };
  const { catalogo, guia, mapa } = dados;
  const midias = conferirMidias(projeto, dados, indice);
  const diagnosticos: Diagnostico[] = [];
  const pendencias: string[] = [];
  function falta(caminho: string, mensagem: string) {
    pendencias.push(mensagem);
    diagnosticos.push({ nivel: 'Erro', origem: 'Arquivos', caminho, mensagem });
  }
  if (!catalogo) falta('/catalogo', 'Importe a entrada do catálogo para obter título, estimativas e dados editoriais.');
  if (catalogo?.mapa && !mapa) falta('/catalogo/mapa', 'O catálogo anuncia um mapa. Importe o arquivo correspondente.');
  if (mapa && catalogo && catalogo.mapa === undefined) falta('/catalogo/mapa', 'Defina a revisão do mapa para anunciá-lo no catálogo.');
  if (midias.arquivos.length && /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(texto(catalogo?.id))) {
    falta('/catalogo/id', 'O ID do guia é um nome de pasta reservado no Windows.');
  }
  for (const erro of estrutura.erros) diagnosticos.push({ nivel: 'Erro', origem: 'Estrutura', ...erro });
  const validacao = validarPublicacaoDeGuia(catalogo, guia, mapa);
  const atual = estrutura.publicacao;
  const revisao = atual && original ? conferirReferencia(atual, dados, original) : [];
  if (!validacao.valido) {
    const erro = validacao.problema;
    if (!estrutura.erros.some(e => e.caminho === erro.caminho)) {
      diagnosticos.push({ nivel: 'Erro', origem: 'Publicação', ...erro });
    }
  }
  for (const erro of revisao) diagnosticos.push({ nivel: 'Erro', origem: 'Revisão', ...erro });
  diagnosticos.push(...midias.diagnosticos);
  if (projeto.cartografia?.pendentes.length) {
    const ctx = indexarMarcadores(projeto);
    for (const [i, r] of projeto.cartografia.pendentes.entries()) {
      const { problemas, conflitos } = avaliarMarcador(ctx, r);
      const motivos = [...conflitos, ...problemas];
      if (!motivos.length) motivos.push('Confirme a posição e os vínculos.');
      diagnosticos.push({
        nivel: r.fora ? 'Aviso' : 'Erro', origem: 'Marcadores pendentes', caminho: '/mapa/pendentes/' + i,
        mensagem: idMapa(r.ponto) + ' · ' + (r.fora ? 'Fora da publicação. ' : '') + motivos.join(' · '),
      });
    }
  }
  const ficha = fichaDe(dados);
  const revisado = projeto.revisaoEditorial?.length === criterios.length;
  if (!revisado) diagnosticos.push({ nivel: 'Aviso', origem: 'Revisão editorial', mensagem: 'Há conferências humanas pendentes em Publicação.' });
  if (!itens(ficha.fontes).length) diagnosticos.push({ nivel: 'Aviso', origem: 'Fontes', caminho: '/ficha/fontes', mensagem: 'Confira as fontes consultadas.' });
  if (midias.usadas.length && (!Array.isArray(ficha.creditosDeMidia) || !ficha.creditosDeMidia.length)) {
    diagnosticos.push({ nivel: 'Aviso', origem: 'Créditos', caminho: '/ficha/creditosDeMidia', mensagem: 'Confira a necessidade de créditos e atribuições.' });
  }
  if (projeto.revisaoContrato !== revisaoDoContrato) diagnosticos.push({ nivel: 'Aviso', origem: 'Contrato', mensagem: 'A análise usa a revisão instalada no Studio.' });
  const bytes = new TextEncoder().encode(serializarConteudoOficial({ versao_esquema: 1, guias: [catalogo] })).length;
  if (bytes > limitesDoConteudoOficial.catalogo) diagnosticos.push({ nivel: 'Erro', origem: 'Catálogo', caminho: '/catalogo', mensagem: 'Esta entrada sozinha excede o limite de 4 MiB do catálogo.' });
  diagnosticos.push({ nivel: 'Informação', origem: 'Catálogo', mensagem: 'O tamanho do catálogo completo (até 4 MiB) depende da incorporação da entrada pelo mantenedor.' });
  const compatibilidade = !original ? 'Guia novo. A disponibilidade do ID depende do catálogo oficial.'
    : !atual ? 'Comparação pendente até completar a estrutura.'
    : revisao.length ? 'Há pendências em relação à referência importada.' : 'Compatível com a referência importada.';
  const alteracoes = original ? compararConteudo(dados, original, indice) : [];
  const estrutural = estrutura.erros[0];
  const publicacao = !validacao.valido ? validacao.problema : revisao[0];
  const estado = !atual ? estrutura.erros.some(e => estruturaInvalida(dados, e)) ? 'invalido' : 'rascunho'
    : diagnosticos.some(d => d.nivel === 'Erro') ? 'estrutural' : 'publicavel';
  return { estado, pendencias, estrutural, publicacao, diagnosticos, dados, midias, compatibilidade, alteracoes, revisado };
}

export function destinoDoDiagnostico(d: Diagnostico) {
  return d.confirmarUrl ? 'publicacao' : d.midia ? 'midias' : d.caminho ? editorDoCaminho(d.caminho) : undefined;
}
