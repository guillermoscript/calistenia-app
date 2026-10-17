import { useTranslation } from 'react-i18next'
import FormCheckPanel from '../components/formcheck/FormCheckPanel'

// Acceso directo sin pasar por una sesión: /lab/form-check. No está enlazado desde el menú.
export default function FormCheckLabPage() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-xl font-semibold">{t('formCheck.title')}</h1>
      <FormCheckPanel />
    </div>
  )
}
