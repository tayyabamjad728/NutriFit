import { useId } from 'react';
import { ArrowUpRight, CalendarDays, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { formatLongDate } from '../data/dates';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
export { Button };
export function PageHeading({title,subtitle,children}) { return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div><div className="flex flex-wrap items-center gap-2">{children}</div></div>; }
export function DateChip() { return <div className="date-chip"><CalendarDays size={14}/> {formatLongDate()}</div>; }
export function Panel({title,subtitle,action,children,className=''}) { return <section className={`panel ${className}`}>{title && <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>}{children}</section>; }
export function MoreLink({to,children='View all'}) { return <Link to={to} className="panel-link">{children}<ChevronRight size={13}/></Link>; }
export function Progress({value,max=100,tone=''}) { return <div className={`progress-track ${tone}`}><progress max={max} value={Math.min(max,Math.max(0,value))}/></div>; }
export function Ring({value,max=100,label,caption,tone=''}) { const pct=Math.min(1,Math.max(0,value/max));return <div className={`wellness-ring ${tone}`}><svg viewBox="0 0 120 120" aria-label={`${Math.round(pct*100)}% of goal`}><circle className="ring-track" cx="60" cy="60" r="51" strokeWidth="8"/><circle className="ring-value" cx="60" cy="60" r="51" strokeWidth="8" strokeDasharray={`${pct*320.44} 320.44`}/></svg><div className="ring-center"><strong>{label}</strong><span>{caption}</span></div></div>; }
export function StatCard({icon:Icon,label,value,unit,trend,tone='',children}) { return <div className="panel"><div className="stat-head"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={18}/></span></div><div className="stat-value">{value}<small>{unit}</small></div><div className="stat-foot"><ArrowUpRight size={12} className="text-primary"/>{trend}</div>{children && <div className="mt-3">{children}</div>}</div>; }
export function Modal({open,onClose,title,description='Enter your details below.',children}) { return <Dialog open={open} onOpenChange={v=>!v&&onClose()}><DialogContent className="modal-body"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>{children}</DialogContent></Dialog>; }
export function Field({label,name,type='text',value,onChange,options,required=false,min,max,step,full=false,placeholder,error,hint,autoComplete,disabled=false}) {
  const id=useId();const describedBy=error?`${id}-err`:hint?`${id}-hint`:undefined;
  const common={id,name,value,onChange,required,disabled,'aria-invalid':error?true:undefined,'aria-describedby':describedBy};
  return <div className={`field ${full?'full':''} ${error?'has-error':''}`}><label htmlFor={id}>{label}</label>{options ? <select {...common}>{options.map(option=><option key={option}>{option}</option>)}</select> : type==='textarea' ? <textarea {...common} placeholder={placeholder}/> : <input {...common} type={type} min={min} max={max} step={step} placeholder={placeholder} autoComplete={autoComplete}/>}{error?<p id={`${id}-err`} role="alert" className="field-error">{error}</p>:hint?<p id={`${id}-hint`} className="field-hint">{hint}</p>:null}</div>;
}
// Password input with the show/hide button INSIDE the box (right side, vertically centred). Messages sit below the box, so they never overlap it.
export function PasswordField({label,name,value,onChange,show,onToggle,error,hint,autoComplete,required=true,full=false}) {
  const id=useId();const describedBy=error?`${id}-err`:hint?`${id}-hint`:undefined;
  return <div className={`field ${full?'full':''} ${error?'has-error':''}`}><label htmlFor={id}>{label}</label><div className="password-box"><input id={id} name={name} type={show?'text':'password'} value={value} onChange={onChange} required={required} autoComplete={autoComplete} aria-invalid={error?true:undefined} aria-describedby={describedBy}/><button type="button" className="password-toggle" onClick={onToggle} aria-label={show?'Hide password':'Show password'} aria-pressed={show}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{error?<p id={`${id}-err`} role="alert" className="field-error">{error}</p>:hint?<p id={`${id}-hint`} className="field-hint">{hint}</p>:null}</div>;
}
export function FormActions({onCancel,label='Save changes',loading=false}) { return <div className="form-actions"><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={loading}>{loading?'Saving…':label}</Button></div>; }
export function EmptyState({children}) { return <div className="py-9 text-center text-sm text-muted-foreground">{children}</div>; }
