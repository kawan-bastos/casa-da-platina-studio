import { useState } from 'react';
import { nome } from '../editorial/editores.ts';
import { contextoEditorial, exportarRoteiro } from '../editorial/exportar-roteiro.ts';
import { identificarBases } from '../editorial/lote-marcadores.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { capitulosDe, chave, passosDe } from '../editorial/roteiro.ts';
import { ExportarJson } from './exportar-json.tsx';
import { Dialogo } from './dialogo.tsx';

export default function ExportarRoteiro({ projeto, selecao, contexto, fechar }: {
  projeto: ProjetoDeGuia; selecao: Set<number>; contexto: boolean; fechar: () => void;
}) {
  const [escopo, escolher] = useState(selecao.size ? 'selecao' : 'todo');

  const capitulos = capitulosDe(projeto);
  const escolhidos = capitulos.filter(c => selecao.has(chave(c)) || passosDe(c).some(p => selecao.has(chave(p))));
  const titulo = contexto ? 'Exportar contexto editorial' : 'Exportar roteiro';

  return <Dialogo titulo={titulo} fechar={fechar}>
    <div className="formulario-dialogo">
      {contexto ? <p>Inventário de edições, expansões, conquistas, roteiro, checklists e mapas. O arquivo inclui descrições de conquistas ocultas e pode conter spoilers.</p> : <>
        <label>Escopo<select value={escopo} onChange={e => escolher(e.currentTarget.value)}>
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
      <ExportarJson tipo={contexto ? 'contexto' : 'roteiro'} fechar={fechar}
        gerar={async () => contexto ? { conteudo: contextoEditorial(projeto, await identificarBases(projeto)), avisos: [] } :
          exportarRoteiro(projeto, escopo === 'todo' ? undefined : selecao)} />
    </div>
  </Dialogo>;
}
