import { useState } from 'react';
import { nome } from '../editorial/editores.ts';
import { contextoEditorial, exportarRoteiro } from '../editorial/exportar-roteiro.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { capitulosDe, chave, passosDe } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { emDesktop, salvarIntercambio } from '../nativo/arquivos.ts';
import { Dialogo } from './dialogo.tsx';

export default function ExportarRoteiro({ projeto, selecao, contexto, fechar }: {
  projeto: ProjetoDeGuia; selecao: Set<number>; contexto: boolean; fechar: () => void;
}) {
  const [escopo, escolher] = useState(selecao.size ? 'selecao' : 'todo');
  const [ocupado, ocupar] = useState(false);
  const [mensagem, informar] = useState('');
  const [erro, avisar] = useState('');
  const [avisos, listar] = useState<string[]>([]);
  const capitulos = capitulosDe(projeto);
  const escolhidos = capitulos.filter(c => selecao.has(chave(c)) || passosDe(c).some(p => selecao.has(chave(p))));
  const titulo = contexto ? 'Exportar contexto editorial' : 'Exportar roteiro';
  async function exportar(copiar: boolean) {
    ocupar(true);
    informar('');
    avisar('');
    listar([]);
    try {
      const resultado = contexto ? { conteudo: contextoEditorial(projeto), avisos: [] } :
        exportarRoteiro(projeto, escopo === 'todo' ? undefined : selecao);
      listar(resultado.avisos);
      if (copiar) {
        await navigator.clipboard.writeText(resultado.conteudo);
        informar('JSON copiado.');
      } else {
        const caminho = await salvarIntercambio(resultado.conteudo, contexto ? 'contexto' : 'roteiro');
        if (caminho) informar('Arquivo salvo em ' + caminho);
      }
    } catch (erro) { avisar(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <Dialogo titulo={titulo} fechar={fechar}>
    <div className="formulario-dialogo">
      {contexto ? <p>Inventário de IDs, títulos, edições, conquistas e referências para produzir o roteiro. O arquivo inclui descrições de conquistas ocultas e pode conter spoilers.</p> : <>
        <label>Escopo<select value={escopo} onChange={e => escolher(e.currentTarget.value)} disabled={ocupado}>
          <option value="todo">Roteiro completo · {capitulos.length} capítulos</option>
          <option value="selecao" disabled={!selecao.size}>Seleção · {selecao.size} registros</option>
        </select></label>
        {escopo === 'selecao' && <details>
          <summary>{escolhidos.length} capítulos na exportação</summary>
          {escolhidos.map(c => <p key={chave(c)}>{nome(c)} · {selecao.has(chave(c)) ? 'Todas as etapas' :
            passosDe(c).filter(p => selecao.has(chave(p))).map(nome).join(', ')}</p>)}
        </details>}
        <small>Inclui as fontes do grupo Roteiro. Fotos locais preparadas usam o endereço de publicação. Fotos locais pendentes ficam de fora.</small>
      </>}
      {erro && <p className="texto-erro" role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {avisos.map((a, i) => <small key={i}>{a}</small>)}
      <div className="acoes-dialogo">
        <button className="botao" onClick={fechar}>Fechar</button>
        <button className="botao" disabled={ocupado} onClick={() => exportar(true)}>Copiar JSON</button>
        <button className="botao principal" disabled={!emDesktop || ocupado} onClick={() => exportar(false)}>Salvar arquivo JSON</button>
      </div>
    </div>
  </Dialogo>;
}
