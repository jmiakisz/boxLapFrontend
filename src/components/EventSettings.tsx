import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { deleteEvent, updateEvent } from '../api/events'
import { getTracks } from '../api/tracks'
import { errorMessage } from '../utils/errors'
import { toLocalInput } from '../utils/time'
import type { Event } from '../types'
import ConfirmButton from './ConfirmButton'
import { cardClass, inputClass, primaryButton, sectionTitle } from './ui'
import { tr } from '../i18n'

/** Zmiana danych i usunięcie eventu (organizator lub administrator). */
export default function EventSettings({ event, onClose }: { event: Event; onClose: () => void }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { data: tracks = [] } = useQuery({ queryKey: ['tracks'], queryFn: getTracks })
  const [name, setName] = useState(event.name)
  const [trackId, setTrackId] = useState(event.trackId)
  const [startAt, setStartAt] = useState(toLocalInput(event.startAt))
  const [endAt, setEndAt] = useState(toLocalInput(event.endAt))

  const save = useMutation({
    mutationFn: () => updateEvent(event.id, {
      name,
      trackId,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
    }),
    onSuccess: (updated) => {
      qc.setQueryData(['event', event.id], updated)
      qc.invalidateQueries({ queryKey: ['events'] })
      onClose()
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      navigate('/events', { replace: true })
    },
  })
  const error = save.error ?? remove.error
  const wrongDates = !!startAt && !!endAt && new Date(endAt) <= new Date(startAt)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!wrongDates) save.mutate()
  }

  return (
    <form onSubmit={submit} className={`${cardClass} mb-8 space-y-4`}>
      <div className="flex items-center justify-between">
        <h2 className={sectionTitle}>{tr('Edycja eventu')}</h2>
        <button type="button" onClick={onClose} className="text-xs text-gray-400 hover:text-white cursor-pointer">
          {tr('Anuluj')}
        </button>
      </div>
      <label className="block text-sm text-gray-300 space-y-1.5">
        <span>{tr('Nazwa')}</span>
        <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm text-gray-300 space-y-1.5">
        <span>{tr('Tor')}</span>
        <select required value={trackId} onChange={(e) => setTrackId(e.target.value)} className={inputClass}>
          {!tracks.some((t) => t.id === trackId) && <option value={trackId}>—</option>}
          {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm text-gray-300 space-y-1.5">
          <span>Start</span>
          <input type="datetime-local" required value={startAt} onChange={(e) => setStartAt(e.target.value)}
            className={inputClass} />
        </label>
        <label className="block text-sm text-gray-300 space-y-1.5">
          <span>{tr('Koniec')}</span>
          <input type="datetime-local" required value={endAt} onChange={(e) => setEndAt(e.target.value)}
            className={inputClass} />
        </label>
      </div>
      {wrongDates && <p className="text-sm text-red-400">{tr('Koniec musi być po początku.')}</p>}
      {error && <p className="text-sm text-red-400">{errorMessage(error, tr('Nie udało się zapisać zmian.'))}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button type="submit" disabled={save.isPending || wrongDates} className={primaryButton}>
          {save.isPending ? tr('Zapisywanie…') : tr('Zapisz')}
        </button>
        <ConfirmButton label={tr('Usuń event')} question={tr('Usunąć event i wszystkie jego czasy?')}
          disabled={remove.isPending} onConfirm={() => remove.mutate()} />
      </div>
    </form>
  )
}
