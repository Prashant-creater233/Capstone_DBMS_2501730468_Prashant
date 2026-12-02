export function Flash({ sp }) {
  return <>{sp?.e && <div className="flash err" role="alert">{sp.e}</div>}{sp?.ok && <div className="flash ok" role="status">{sp.ok}</div>}</>;
}
export function Table({ head, rows, bars }) {
  return (
    <div className="tablewrap"><table>
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c ?? <i>NULL</i>}</td>)}</tr>)
        : <tr><td colSpan={head.length}>No rows.</td></tr>}</tbody>
    </table></div>);
}
export const Chip = ({ domain }) => <span className={'chip d-' + String(domain).replace(/\W/g, '')}>{domain}</span>;
export const Meter = ({ v, max, label }) => (
  <div className="meter" title={label}><i style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></div>);
