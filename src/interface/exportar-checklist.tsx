import { useState } from 'react';
import { fichaDe, itens } from '../editorial/editores.ts';
import { exportarChecklist } from '../editorial/exportar-checklist.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { Dialogo } from './dialogo.tsx';
import { ExportarJson } from './exportar-json.tsx';
import { Opcoes } from './propriedades.tsx';

export default function ExportarChecklist({ projeto, selecao, fechar }: {
  projeto: ProjetoDeGuia; selecao: Set<number>; fechar: () => void;
}) {
  const ficha = fichaDe(projeto.rascunho);
  const [escopo, escolher] = useState(selecao.size ? 'selecao' : 'todo');
  const [edicao, filtrarEdicao] = useState('');
  const [expansao, filtrarExpansao] = useState('');
  const [fontes, incluirFontes] = useState(false);
  return <Dialogo titulo="Exportar checklist" fechar={fechar}>
    <div className="formulario-dialogo">
      <label>Escopo<select value={escopo} onChange={e => escolher(e.currentTarget.value)}>
        <option value="todo">Todas as listas · {itens(ficha.listas).length}</option>
        <option value="selecao" disabled={!selecao.size}>Seleção · {selecao.size} registros</option>
      </select></label>
      {escopo === 'selecao' && <small>Uma lista marcada inclui todos os seus itens. Para exportar apenas alguns itens, marque-os sem marcar a lista.</small>}
      <label>Edição<select value={edicao} onChange={e => filtrarEdicao(e.currentTarget.value)}>
        <option value="">Todas as edições</option><Opcoes registros={itens(ficha.edicoes)} />
      </select></label>
      {itens(ficha.expansoes).length > 0 && <label>Expansão<select value={expansao} onChange={e => filtrarExpansao(e.currentTarget.value)}>
        <option value="">Todo o jogo</option><Opcoes registros={itens(ficha.expansoes)} />
      </select></label>}
      {expansao && <small>Inclui listas e itens vinculados à expansão por conquistas, roteiro ou mapa.</small>}
      <label className="check"><input type="checkbox" checked={fontes} onChange={e => incluirFontes(e.currentTarget.checked)} />
        Incluir fontes de Informações do jogo</label>
      <ExportarJson tipo="checklist" fechar={fechar} gerar={() => exportarChecklist(projeto, {
        selecao: escopo === 'selecao' ? selecao : undefined, edicao, expansao, fontes,
      })} />
    </div>
  </Dialogo>;
}
