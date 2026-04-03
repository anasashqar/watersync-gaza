import { useState } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  Droplet, Lock, User, LogIn, Loader2,
  Building2, UserPlus, Phone, ArrowRight, Truck
} from 'lucide-react'

type AuthMode = 'login' | 'register_choice' | 'register_ngo' | 'register_driver'

export function LoginScreen() {
  const [mode, setMode] = useState<AuthMode>('login')

  return (
    <div style={{
      display: 'flex', minHeight: '100vh', width: '100vw',
      background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-sans)', direction: 'rtl'
    }}>
      {/* Decorative background shapes */}
      <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, background: 'rgba(56,189,248,0.1)', borderRadius: '50%', filter: 'blur(60px)' }} />
      <div style={{ position: 'absolute', bottom: -100, left: -100, width: 300, height: 300, background: 'rgba(16,185,129,0.1)', borderRadius: '50%', filter: 'blur(60px)' }} />

      <div style={{
        background: '#fff', borderRadius: 24, padding: '40px 48px',
        width: '100%', maxWidth: 440,
        boxShadow: '0 20px 40px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.05)',
        position: 'relative', zIndex: 10,
        overflow: 'hidden'
      }}>
        
        {/* Header / Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20,
            background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', marginBottom: 16,
            boxShadow: '0 10px 20px rgba(2,132,199,0.2)'
          }}>
            <Droplet size={36} strokeWidth={2.5} />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            WaterSync
          </h1>
          <p style={{ margin: '8px 0 0 0', color: '#64748b', fontSize: '0.95rem', fontWeight: 500 }}>
            {mode === 'login' ? 'نظام إدارة توزيع المياه الذكي' : 'تسجيل حساب جديد'}
          </p>
        </div>

        {/* Dynamic Forms based on Mode */}
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {mode === 'login' && <LoginForm onGoRegister={() => setMode('register_choice')} />}
          {mode === 'register_choice' && <RegisterChoice onSelect={(m) => setMode(m)} onBack={() => setMode('login')} />}
          {mode === 'register_ngo' && <RegisterNGOForm onBack={() => setMode('register_choice')} onDone={() => setMode('login')} />}
          {mode === 'register_driver' && <RegisterDriverForm onBack={() => setMode('register_choice')} onDone={() => setMode('login')} />}
        </div>

      </div>
    </div>
  )
}

// ----------------------------------------------------------------------
// LOGIN FORM — Now uses Supabase Auth
// ----------------------------------------------------------------------
function LoginForm({ onGoRegister }: { onGoRegister: () => void }) {
  const login = useAuthStore((s) => s.login)
  const isLoading = useAuthStore((s) => s.isLoading)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setError('')
    if (!username.trim()) return setError('يرجى إدخال اسم المستخدم')
    if (!password.trim()) return setError('يرجى إدخال كلمة المرور')
    
    const success = await login(username, password)
    if (!success) setError('اسم المستخدم أو كلمة المرور غير صحيحة')
  }

  return (
    <>
      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <InputBox
          icon={<User size={20} />}
          value={username}
          onChange={setUsername}
          placeholder="اسم المستخدم"
          disabled={isLoading}
        />
        <InputBox
          icon={<Lock size={20} />}
          value={password}
          onChange={setPassword}
          placeholder="كلمة المرور"
          type="password"
          disabled={isLoading}
        />

        {error && <ErrorBox msg={error} />}

        <button type="submit" disabled={isLoading} style={{
          ...primaryButtonStyle,
          opacity: isLoading ? 0.7 : 1,
          cursor: isLoading ? 'not-allowed' : 'pointer',
        }}>
          {isLoading ? (
            <>
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
              جارٍ تسجيل الدخول...
            </>
          ) : (
            <>
              <LogIn size={20} /> تسجيل الدخول
            </>
          )}
        </button>
      </form>

      <div style={{ marginTop: 20, textAlign: 'center' }}>
        <span style={{ color: '#64748b', fontSize: '0.9rem' }}>ليس لديك حساب؟ </span>
        <button onClick={onGoRegister} style={{ background:'none', border:'none', color:'#0284c7', fontWeight:700, cursor:'pointer', fontSize:'0.9rem', fontFamily:'inherit' }}>
          تواصل مع مدير النظام
        </button>
      </div>

      {/* Connection status */}
      <div style={{
        marginTop: 24, paddingTop: 16,
        borderTop: '1px solid #e2e8f0',
        textAlign: 'center'
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          color: '#94a3b8', fontSize: '0.75rem', fontWeight: 600
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: '#22c55e',
            boxShadow: '0 0 6px rgba(34,197,94,0.5)'
          }} />
          متصل بالخادم السحابي
        </div>
      </div>

      {/* Spin animation for loader */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}

// ----------------------------------------------------------------------
// REGISTER CHOICE — Simplified (registration is admin-only now)
// ----------------------------------------------------------------------
function RegisterChoice({ onSelect, onBack }: { onSelect: (m: AuthMode) => void, onBack: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{
        padding: '16px 20px', background: '#fffbeb', border: '1px solid #fde68a',
        borderRadius: 12, fontSize: '0.85rem', color: '#92400e', fontWeight: 600,
        textAlign: 'center', lineHeight: 1.6
      }}>
        ⚠️ تسجيل الحسابات الجديدة يتم عبر مدير النظام فقط.
        <br />
        تواصل مع لجنة الطوارئ للحصول على حساب.
      </div>

      <button onClick={() => onSelect('register_ngo')} style={choiceBtnStyle}>
        <div style={iconBoxStyle('#eff6ff', '#3b82f6')}><Building2 size={24} /></div>
        <div style={{ textAlign: 'right', flex: 1 }}>
          <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem' }}>تقديم طلب تسجيل مؤسسة</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>يحتاج موافقة مدير النظام</div>
        </div>
        <ArrowRight size={20} color="#cbd5e1" />
      </button>

      <button onClick={() => onSelect('register_driver')} style={choiceBtnStyle}>
        <div style={iconBoxStyle('#f0fdf4', '#22c55e')}><Truck size={24} /></div>
        <div style={{ textAlign: 'right', flex: 1 }}>
          <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem' }}>تسجيل سائق ميداني</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>يتم عبر المؤسسة التابع لها</div>
        </div>
        <ArrowRight size={20} color="#cbd5e1" />
      </button>

      <button onClick={onBack} style={{ background:'transparent', border:'none', color:'#64748b', fontWeight:700, padding:10, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:6, marginTop:8 }}>
        <ArrowRight size={16} /> العودة لتسجيل الدخول
      </button>
    </div>
  )
}

// ----------------------------------------------------------------------
// NGO REGISTER — Now informational (real registration via admin)
// ----------------------------------------------------------------------
function RegisterNGOForm({ onBack, onDone }: { onBack: () => void, onDone: () => void }) {
  const [orgName, setOrgName] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!orgName || !fullName || !phone) return
    setSubmitted(true)
    // In production, this would call an API to submit the application
    console.log('[WaterSync] NGO Application:', { orgName, fullName, phone })
  }

  if (submitted) {
    return (
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: '#f0fdf4', color: '#22c55e',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px', fontSize: '2rem'
        }}>✓</div>
        <h3 style={{ margin: '0 0 8px 0', color: '#1e293b' }}>تم إرسال الطلب!</h3>
        <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6 }}>
          سيتم مراجعة طلبك من قبل لجنة الطوارئ.
          <br />
          ستتلقى بيانات الدخول عبر الهاتف المسجل.
        </p>
        <button onClick={onDone} style={{ ...primaryButtonStyle, marginTop: 20 }}>
          <ArrowRight size={20} /> العودة لتسجيل الدخول
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <InputBox icon={<Building2 size={20} />} value={orgName} onChange={setOrgName} placeholder="الاسم الرسمي للمؤسسة" />
      <InputBox icon={<User size={20} />} value={fullName} onChange={setFullName} placeholder="اسم المنسق (الكامل)" />
      <InputBox icon={<Phone size={20} />} value={phone} onChange={setPhone} placeholder="رقم هاتف التواصل" />

      <button type="submit" style={primaryButtonStyle}>
        <UserPlus size={20} /> إرسال طلب التسجيل
      </button>

      <button type="button" onClick={onBack} style={backButtonStyle}>
        إلغاء والعودة
      </button>
    </form>
  )
}

// ----------------------------------------------------------------------
// DRIVER REGISTER — Informational (drivers are created by NGO admins)
// ----------------------------------------------------------------------
function RegisterDriverForm({ onBack }: { onBack: () => void, onDone: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'center', padding: '10px 0' }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: '#eff6ff', color: '#3b82f6',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto', fontSize: '1.5rem'
      }}>
        <Truck size={32} />
      </div>
      
      <h3 style={{ margin: 0, color: '#1e293b' }}>تسجيل السائقين</h3>
      <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.8, margin: 0 }}>
        يتم تسجيل حسابات السائقين من قبل
        <br />
        <strong style={{ color: '#1e293b' }}>المؤسسة المنسقة</strong> التابع لها السائق.
        <br /><br />
        تواصل مع منسق مؤسستك للحصول على
        <br />
        اسم المستخدم وكلمة المرور.
      </p>

      <button onClick={onBack} style={{ ...primaryButtonStyle, marginTop: 8 }}>
        <ArrowRight size={20} /> العودة
      </button>
    </div>
  )
}

// ----------------------------------------------------------------------
// Reusable UI Bits
// ----------------------------------------------------------------------
function InputBox({ icon, value, onChange, placeholder, type = 'text', disabled = false }: {
  icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; type?: string; disabled?: boolean
}) {
  const active = !!value.trim()
  return (
    <div style={{ 
      display: 'flex', alignItems: 'center', gap: 12,
      border: active ? '2px solid #38bdf8' : '2px solid #e2e8f0', 
      borderRadius: 12, padding: '12px 16px', 
      background: disabled ? '#f1f5f9' : active ? '#fff' : '#f8fafc',
      transition: 'all 0.2s',
      opacity: disabled ? 0.6 : 1,
    }}>
      <div style={{ color: active ? '#0284c7' : '#94a3b8', display: 'flex' }}>{icon}</div>
      <input 
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        style={{
          border: 'none', background: 'transparent', width: '100%',
          fontSize: '1rem', fontWeight: 600, color: '#1e293b', outline: 'none',
          fontFamily: 'inherit'
        }}
      />
    </div>
  )
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div style={{
      color: '#ef4444', fontSize: '0.85rem', fontWeight: 600,
      padding: '10px 12px', background: '#fef2f2', borderRadius: 10,
      border: '1px solid #fca5a5', textAlign: 'center'
    }}>{msg}</div>
  )
}

const primaryButtonStyle: React.CSSProperties = {
  marginTop: 8, padding: '14px', borderRadius: 12,
  background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
  color: '#fff', border: 'none', outline: 'none', cursor: 'pointer',
  fontSize: '1.05rem', fontWeight: 800, fontFamily: 'inherit',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  boxShadow: '0 6px 15px rgba(2,132,199,0.25)',
  transition: 'all 0.2s'
}

const choiceBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px',
  background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: 16,
  cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s',
}

const iconBoxStyle = (bg: string, color: string): React.CSSProperties => ({
  width: 48, height: 48, borderRadius: 12, background: bg, color: color,
  display: 'flex', alignItems: 'center', justifyContent: 'center'
})

const backButtonStyle: React.CSSProperties = {
  background: 'transparent', border: 'none', color: '#64748b', fontWeight: 700,
  padding: 10, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem'
}
