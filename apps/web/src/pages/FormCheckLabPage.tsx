import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import FormCheckPanel from '../components/formcheck/FormCheckPanel'
import { Button } from '../components/ui/button'
import type { FormCheckKind } from '@calistenia/core/lib/form-check'

// Acceso directo sin pasar por una sesión: /lab/form-check. No está enlazado desde el menú.
export default function FormCheckLabPage() {
  const { t } = useTranslation()
  const [kind, setKind] = useState<FormCheckKind>('pushup')
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-xl font-semibold">{t('formCheck.title')}</h1>
      <div className="flex gap-2">
        <Button variant={kind === 'pushup' ? 'default' : 'outline'} aria-pressed={kind === 'pushup'} onClick={() => setKind('pushup')}>
          {t('formCheck.title.pushup')}
        </Button>
        <Button variant={kind === 'squat' ? 'default' : 'outline'} aria-pressed={kind === 'squat'} onClick={() => setKind('squat')}>
          {t('formCheck.title.squat')}
        </Button>
        <Button variant={kind === 'plank' ? 'default' : 'outline'} aria-pressed={kind === 'plank'} onClick={() => setKind('plank')}>
          {t('formCheck.title.plank')}
        </Button>
      </div>
      <FormCheckPanel key={kind} kind={kind} />
    </div>
  )
}
