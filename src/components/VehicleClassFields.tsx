import type { VehicleClass } from '../types'
import { tr } from '../i18n'

interface Props {
  value: VehicleClass
  onChange: (patch: Partial<VehicleClass>) => void
}

export default function VehicleClassFields({ value: vc, onChange }: Props) {
  const toggleType = (t: string) => {
    const types = vc.types.includes(t) ? vc.types.filter((x) => x !== t) : [...vc.types, t]
    // Ukryta kategoria moto nadal obowiązywałaby na serwerze i blokowała auta
    onChange(types.includes('motorcycle') ? { types } : { types, categories: [] })
  }

  const toggleCategory = (c: string) =>
    onChange({
      categories: vc.categories.includes(c)
        ? vc.categories.filter((x) => x !== c)
        : [...vc.categories, c],
    })

  return (
    <>
      <input
        required
        placeholder={tr('Nazwa klasy (np. Moto 600cc Sport)')}
        value={vc.name}
        onChange={(e) => onChange({ name: e.target.value })}
        className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                   focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-500 mb-2 block">{tr('Typ pojazdu')}</label>
          <div className="flex gap-2">
            {['motorcycle', 'car'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleType(t)}
                className={`text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  vc.types.includes(t)
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {t === 'motorcycle' ? 'Moto' : tr('Auto')}
              </button>
            ))}
          </div>
        </div>

        {vc.types.includes('motorcycle') && (
          <div>
            <label className="text-xs text-gray-500 mb-2 block">{tr('Kategoria moto')}</label>
            <div className="flex flex-wrap gap-1.5">
              {['sport', 'naked', 'supermoto', 'other'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCategory(c)}
                  className={`text-xs px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    vc.categories.includes(c)
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-500 mb-2 block">{tr('Pojemność cc (zakres)')}</label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="min"
              value={vc.minCc ?? ''}
              onChange={(e) => onChange({ minCc: e.target.value ? Number(e.target.value) : null })}
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                         focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
            />
            <input
              type="number"
              placeholder="max"
              value={vc.maxCc ?? ''}
              onChange={(e) => onChange({ maxCc: e.target.value ? Number(e.target.value) : null })}
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                         focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-2 block">{tr('Moc KM (zakres)')}</label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="min"
              value={vc.minHp ?? ''}
              onChange={(e) => onChange({ minHp: e.target.value ? Number(e.target.value) : null })}
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                         focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
            />
            <input
              type="number"
              placeholder="max"
              value={vc.maxHp ?? ''}
              onChange={(e) => onChange({ maxHp: e.target.value ? Number(e.target.value) : null })}
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                         focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
            />
          </div>
        </div>
      </div>
    </>
  )
}
