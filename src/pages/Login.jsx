import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ArrowLeft, Mail, Phone } from 'lucide-react'

export default function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('email') // 'email' | 'phone'
  const [step, setStep] = useState('input') // 'input' | 'otp'
  const [value, setValue] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSend() {
    setError('')
    setLoading(true)
    try {
      if (mode === 'email') {
        const { error: err } = await supabase.auth.signInWithOtp({ email: value })
        if (err) throw err
      } else {
        const phone = value.startsWith('+') ? value : `+33${value.replace(/^0/, '')}`
        const { error: err } = await supabase.auth.signInWithOtp({ phone })
        if (err) throw err
      }
      setStep('otp')
    } catch (err) {
      setError(err.message || "Erreur lors de l'envoi")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify() {
    setError('')
    setLoading(true)
    try {
      let result
      if (mode === 'email') {
        result = await supabase.auth.verifyOtp({ email: value, token: otp, type: 'email' })
      } else {
        const phone = value.startsWith('+') ? value : `+33${value.replace(/^0/, '')}`
        result = await supabase.auth.verifyOtp({ phone, token: otp, type: 'sms' })
      }
      if (result.error) throw result.error

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
        const role = profile?.role || 'guest'
        if (role === 'orga' || role === 'admin') navigate('/orga/dashboard')
        else if (role === 'promoteur') navigate('/promo/dashboard')
        else navigate('/app/home')
      }
    } catch (err) {
      setError(err.message || 'Code invalide')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10" style={{ background: '#0A0A0A' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gradient mb-2">linky</h1>
          <p className="text-white/40 text-sm">La scène urbaine, en un clic</p>
        </div>

        <div className="glass p-6 rounded-card shadow-card">
          {step === 'input' ? (
            <>
              <h2 className="font-bold text-white text-xl mb-1">Se connecter</h2>
              <p className="text-white/40 text-sm mb-6">Pas de compte ? On en crée un automatiquement.</p>

              <div className="flex gap-2 mb-5">
                <button
                  onClick={() => setMode('email')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-btn text-sm font-medium transition-colors ${
                    mode === 'email' ? 'bg-accent text-black' : 'bg-white/06 text-white/60 hover:bg-white/10'
                  }`}
                >
                  <Mail size={15} /> Email
                </button>
                <button
                  onClick={() => setMode('phone')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-btn text-sm font-medium transition-colors ${
                    mode === 'phone' ? 'bg-accent text-black' : 'bg-white/06 text-white/60 hover:bg-white/10'
                  }`}
                >
                  <Phone size={15} /> Téléphone
                </button>
              </div>

              <div className="mb-4">
                <label className="label">
                  {mode === 'email' ? 'Adresse email' : 'Numéro de téléphone'}
                </label>
                <input
                  type={mode === 'email' ? 'email' : 'tel'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  placeholder={mode === 'email' ? 'ton@email.com' : '06 xx xx xx xx'}
                  className="input-base"
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                />
              </div>

              {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

              <button onClick={handleSend} disabled={!value || loading} className="btn-primary w-full">
                {loading ? 'Envoi...' : 'Recevoir le code'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setStep('input')}
                className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm mb-5 transition-colors"
              >
                <ArrowLeft size={14} /> Retour
              </button>
              <h2 className="font-bold text-white text-xl mb-1">Code de confirmation</h2>
              <p className="text-white/40 text-sm mb-6">
                Envoyé à <span className="text-white/70">{value}</span>
              </p>

              <div className="mb-4">
                <label className="label">Code à 6 chiffres</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="input-base text-2xl font-bold tracking-[0.5em] text-center"
                  onKeyDown={e => e.key === 'Enter' && handleVerify()}
                />
              </div>

              {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

              <button onClick={handleVerify} disabled={otp.length < 6 || loading} className="btn-primary w-full">
                {loading ? 'Vérification...' : 'Se connecter'}
              </button>

              <button onClick={handleSend} className="w-full text-center text-white/40 text-xs mt-4 hover:text-white/60 transition-colors">
                Renvoyer le code
              </button>
            </>
          )}
        </div>

        <p className="text-center text-white/20 text-xs mt-6">
          En continuant, tu acceptes nos CGU et notre politique de confidentialité.
        </p>
      </div>
    </div>
  )
}
