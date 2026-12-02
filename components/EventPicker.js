'use client';
export default function EventPicker({ events, current, action }) {
  return (
    <form action={action}>
      <select name="e" defaultValue={current} aria-label="Choose event" onChange={(e) => e.target.form.requestSubmit()}>
        {events.map((e) => <option key={e.event_id} value={e.event_id}>{e.event_name}</option>)}
      </select>
    </form>);
}
