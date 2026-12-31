import { usarConfirmacao } from './dialogo.tsx';
import { useState } from 'react';
import { destino } from '../editorial/biblioteca.ts';
import { criterios, conferencias } from '../editorial/conferencia.ts';
import { fichaDe, ids, itens, nome, objetoOuVazio, texto } from '../editorial/editores.ts';
import { secoes } from '../editorial/navegacao.ts';
import { revisaoDoContrato } from '../editorial/projeto.ts';
import { inventario, prepararContribuicao, versaoStudio } from '../editorial/publicacao.ts';
import { destinoDoDiagnostico, type Diagnostico, type DiagnosticoDoProjeto } from '../editorial/validacao.ts';
import { exportarContribuicao } from '../nativo/arquivos.ts';
import { usarMidias } from './imagem.tsx';

export const estados = {
  rascunho: 'Rascunho incompleto',
  invalido: 'Estrutura inválida',
  estrutural: 'Estrutura válida',
  publicavel: 'Exportável para revisão editorial',
};

type Props = { resultado: DiagnosticoDoProjeto; corrigir: (d: Diagnostico) => void };

function ListaDeDiagnosticos({ itens, corrigir }: { itens: Diagnostico[]; corrigir: Props['corrigir'] }) {
  const grupos = new Map<string, Diagnostico[]>();
  for (const d of itens) {
    const editor = destinoDoDiagnostico(d);
    const grupo = editor ? secoes[editor] : d.origem;
    if (!grupos.has(grupo)) grupos.set(grupo, []);
    grupos.get(grupo)!.push(d);
  }
  return <div className="lista-diagnosticos">
    {[...grupos].map(([grupo, lista]) => <section key={grupo}>
      <h3>{grupo}</h3>
      {lista.map((d, i) => <div className="linha-revisao" key={i}>
        <div>
          <strong className={d.nivel === 'Erro' ? 'texto-erro' : d.nivel === 'Aviso' ? 'aviso' : 'informacao'}>
            {d.nivel} · {d.origem}
          </strong>
          <p>{d.mensagem}</p>
          {d.midia && <small>{d.midia.nome || 'Referência ausente'}</small>}
          {d.caminho && <details><summary>Detalhes</summary><code>{d.caminho} {d.codigo}</code></details>}
        </div>
        {destinoDoDiagnostico(d) && <button className="botao" onClick={() => corrigir(d)}>
          {d.confirmarUrl ? 'Conferir URL' : d.midia ? 'Ver na biblioteca' : 'Ir ao editor'}
        </button>}
      </div>)}
    </section>)}
  </div>;
}

function Resumo({ resultado }: Pick<Props, 'resultado'>) {
  const { projeto, navegar } = usarMidias();
  const { catalogo, mapa } = resultado.dados;
  const anterior = projeto.original?.catalogo;
  const ficha = fichaDe(resultado.dados);
  const versaoMapa = texto(objetoOuVazio(catalogo?.mapa).versao);
  return <section className="resumo-revisao">
    <div className="cabecalho-lista">
      <strong>{estados[resultado.estado]}</strong>
      <span>{resultado.revisado ? 'Revisão editorial registrada' : (projeto.revisaoEditorial?.length ?? 0) + ' de ' + criterios.length + ' conferências registradas'}</span>
    </div>
    <p>{resultado.compatibilidade}</p>
    <dl>
      <dt>Guia</dt><dd>{texto(catalogo?.id) || 'ID pendente'} · {texto(catalogo?.versao) || 'Revisão pendente'}
        {anterior && ' · Base ' + texto(anterior.versao)}</dd>
      <dt>Mapa</dt><dd>{versaoMapa || (mapa ? 'Revisão pendente' : 'Sem mapa')}
        {anterior?.mapa && ' · Base ' + texto(objetoOuVazio(anterior.mapa).versao)}</dd>
      <dt>Plataformas</dt><dd>{ids(catalogo?.plataformas).join(', ') || 'Pendentes'}</dd>
      <dt>Edições</dt><dd>{itens(ficha.edicoes).map(nome).join(', ') || 'Pendentes'}</dd>
    </dl>
    <div className="acoes-lista">
      <button className="botao" onClick={() => navegar('geral')}>Editar revisões</button>
      <button className="botao" onClick={() => navegar('edicoes')}>Conferir edições</button>
    </div>
    <details>
      <summary>Versões e limites</summary>
      <p>Studio {versaoStudio} · Projeto {projeto.versaoProjeto} · Contrato {revisaoDoContrato}</p>
      <p>Distribuição no Pages · Catálogo no esquema 1 (4 MiB), guia no esquema 2 (1 MiB) e mapa no esquema 2 (4 MiB).</p>
      <p>O contrato mede os pacotes com os campos do publicador. O mantenedor confere o catálogo completo.</p>
    </details>
  </section>;
}

function Comparacao({ resultado }: Pick<Props, 'resultado'>) {
  const { projeto } = usarMidias();
  if (!projeto.original) return null;
  const grupos = new Map<string, string[]>();
  for (const a of resultado.alteracoes) {
    if (!grupos.has(a.grupo)) grupos.set(a.grupo, []);
    grupos.get(a.grupo)!.push(a.tipo + ' · ' + a.nome);
  }
  return <details>
    <summary>Alterações desde a importação · {resultado.alteracoes.length}</summary>
    {resultado.alteracoes.length === 0 && <p>Sem alterações identificadas no conteúdo.</p>}
    {[...grupos].map(([grupo, linhas]) => <details key={grupo}>
      <summary>{grupo} · {linhas.length}</summary>
      <ul>{linhas.map((linha, i) => <li key={i}>{linha}</li>)}</ul>
    </details>)}
  </details>;
}

export function Validacao({ resultado, corrigir }: Props) {
  const { navegar } = usarMidias();
  const [nivel, filtrar] = useState('');
  const visiveis = resultado.diagnosticos.filter(d => !nivel || d.nivel === nivel);
  return <div className="painel-revisao">
    <Resumo resultado={resultado} />
    {!!projeto.cartografia?.pendentes.length && <section className="resumo-revisao">
      <strong>Marcadores pendentes · {projeto.cartografia.pendentes.length}</strong>
      <p>{projeto.cartografia.pendentes.filter(r => r.fora).length} fora da publicação por decisão do autor.
        Conclua os demais ou deixe-os fora em Mapas. Atualizações pendentes preservam a versão confirmada.</p>
      <button className="botao" onClick={() => navegar('mapas')}>Abrir Mapas</button>
    </section>}
    <Comparacao resultado={resultado} />
    <div className="cabecalho-lista">
      <div className="acoes-lista" aria-label="Filtrar diagnósticos">
        {['', 'Erro', 'Aviso', 'Informação'].map(n => <button key={n} className="botao" aria-pressed={nivel === n} onClick={() => filtrar(n)}>
          {n || 'Todos'} · {resultado.diagnosticos.filter(d => !n || d.nivel === n).length}
        </button>)}
      </div>
      <button className="botao" onClick={() => navegar('publicacao')}>Preparar publicação</button>
    </div>
    <p className="dica">Cada chamada do contrato informa o primeiro problema encontrado. Corrija o registro para atualizar a análise.</p>
    {visiveis.length ? <ListaDeDiagnosticos itens={visiveis} corrigir={corrigir} /> : <p>Sem ocorrências neste filtro.</p>}
  </div>;
}

function Conferencia() {
  const { projeto, alterar, ir } = usarMidias();
  const registrados = projeto.revisaoEditorial ?? [];
  return <details open>
    <summary>Conferência editorial · {registrados.length} de {criterios.length}</summary>
    <p>Marque as verificações que você realizou. O relatório inclui as declarações. As notas privadas ficam no projeto.</p>
    <div className="criterios">
      {criterios.map(c => <label key={c} className="check">
        <input type="checkbox" checked={registrados.includes(c)} onChange={e => alterar({ ...projeto,
          revisaoEditorial: e.currentTarget.checked ? [...registrados, c] : registrados.filter(v => v !== c),
        })} />{conferencias[c]}
      </label>)}
    </div>
    <button className="botao" onClick={() => ir('/ficha/validacao')}>Abrir fontes, créditos e notas</button>
  </details>;
}

function InventarioDeMidias({ resultado, corrigir }: Props) {
  const { projeto, alterar } = usarMidias();
  const { usadas, arquivos } = resultado.midias;
  const confirmadas = new Set(projeto.urlsConfirmadas);
  return <details open={usadas.some(m => !m.local && !m.video && !m.importada && !confirmadas.has(m.referencia))}>
    <summary>Mídias · {usadas.length} referências em uso · {arquivos.length} arquivos locais</summary>
    <p>Confirme as novas URLs já disponíveis. Os arquivos locais preparados seguem para o Pages após aprovação.</p>
    <div className="lista-inventario">
      {usadas.map(m => {
        const alvo = m.local && destino(projeto, m.local);
        return <div className="linha-revisao" key={(m.video ? 'v' : 'i') + m.referencia} data-referencia={m.referencia}>
          <div>
            <strong>{m.nome || 'Referência ausente'} · {m.usos.length} usos</strong>
            <small>{m.video ? 'YouTube' : m.local ? alvo?.pronto ? alvo.caminho : 'Destino pendente' : m.importada ? 'URL importada' : 'URL nova'}</small>
            {!m.local && !m.video && !m.invalida && !m.importada && <label className="check">
              <input type="checkbox" checked={confirmadas.has(m.referencia)} onChange={e => alterar({ ...projeto,
                urlsConfirmadas: e.currentTarget.checked ? [...confirmadas, m.referencia] : [...confirmadas].filter(v => v !== m.referencia),
              })} />Confirmei a disponibilidade de {m.referencia}
            </label>}
          </div>
          <button className="botao" onClick={() => corrigir({ nivel: 'Informação', origem: 'Mídias', midia: m, caminho: m.usos[0].caminho, mensagem: 'Confira os usos desta referência.' })}>Ver mídia</button>
        </div>;
      })}
    </div>
  </details>;
}

export function Publicacao(props: Props) {
  const { resultado, corrigir } = props;
  const { projeto, executar, navegar, podeImportar } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const [entrega, concluir] = useState<{ caminho: string; projeto: typeof projeto }>();
  const erros = resultado.diagnosticos.filter(d => d.nivel === 'Erro');
  const avisos = resultado.diagnosticos.filter(d => d.nivel === 'Aviso');
  async function exportar() {
    if (!await pedirConfirmacao('Criar uma nova pasta com os arquivos listados e as conferências declaradas? A contribuição seguirá para revisão do mantenedor.')) return;
    concluir(undefined);
    executar(async () => {
      const caminho = await exportarContribuicao(prepararContribuicao(projeto));
      if (caminho) concluir({ caminho, projeto });
      return undefined;
    });
  }
  return <div className="painel-revisao">
    <Resumo resultado={resultado} />
    {erros.length > 0 && <details open>
      <summary className="texto-erro">{erros.length} impedimentos à exportação</summary>
      <ListaDeDiagnosticos itens={erros} corrigir={corrigir} />
    </details>}
    <div className="cabecalho-lista">
      <button className="botao" onClick={() => navegar('validacao')}>Ver validação · {avisos.length} avisos</button>
      <button className="botao principal" disabled={!podeImportar || resultado.estado !== 'publicavel'} onClick={exportar}>Exportar contribuição</button>
    </div>
    {entrega?.projeto === projeto && <section className="resumo-revisao" role="status">
      <strong>Contribuição gravada em {entrega.caminho}</strong>
      <ol>
        <li>Revise os arquivos e o relatório.</li>
        <li>Adicione a fonte do guia a conteudo/ e incorpore a entrada à lista guias de conteudo/catalogo-dos-guias.json.</li>
        <li>Inclua o mapa e as mídias autorizadas nos caminhos indicados, quando houver.</li>
        <li>Abra uma contribuição pelo GitHub e aguarde a revisão editorial, a aprovação e a publicação oficial.</li>
      </ol>
    </section>}
    <Comparacao resultado={resultado} />
    <InventarioDeMidias {...props} />
    <Conferencia />
    <details open>
      <summary>Arquivos da contribuição</summary>
      {inventario(resultado).map(caminho => <p key={caminho}><code>{caminho}</code></p>)}
      {erros.length > 0 && <small>Resolva os impedimentos para completar o inventário.</small>}
    </details>
  </div>;
}
