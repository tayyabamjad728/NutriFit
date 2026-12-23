import { useEffect, useRef, useState } from 'react';
import { Pencil, Camera, Trash2, Target, Leaf, Mail, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNutriFit } from '../store';
import { configService } from '../services/api';
import { PageHeading, Panel, Button, Modal, Field, FormActions } from '../components/ui';
import { validateFullName, isEmail } from '../data/validators';
import { GENDER_OPTIONS, GOAL_OPTIONS, ACTIVITY_OPTIONS, DIET_OPTIONS } from '../data/options';

const initials = name => (name || '').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();

export default function Profile() {
  const { profile, setProfile } = useNutriFit();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [minAge, setMinAge] = useState(13);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const file = useRef(null);
  useEffect(() => { configService.get().then(c => setMinAge(c.minAge)); }, []);

  const open = () => { setForm({ ...profile }); setErrors({}); setEditing(true); };
  const change = e => { const { name, value } = e.target; setForm(f => ({ ...f, [name]: value })); setErrors(x => ({ ...x, [name]: '' })); };

  const photo = e => {
    const selected = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!selected) return;
    if (!selected.type.startsWith('image/')) { toast.error('Please choose an image file.'); return; }
    if (selected.size > 5 * 1024 * 1024) { toast.error('Choose an image smaller than 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') { setProfile(p => ({ ...p, avatar: reader.result })); setForm(f => ({ ...f, avatar: reader.result })); toast.success('Profile picture updated'); } };
    reader.readAsDataURL(selected);
  };

  const removePhoto = () => {
    setProfile(p => ({ ...p, avatar: '' }));
    setForm(f => ({ ...f, avatar: '' }));
    setConfirmRemovePhoto(false);
    toast.success('Profile picture removed.');
  };

  const save = e => {
    e.preventDefault();
    const errs = {};
    const nameError = validateFullName(form.name);
    if (nameError) errs.name = nameError;
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address.';
    const age = Number(form.age);
    if (!Number.isInteger(age) || age < minAge || age > 120) errs.age = `Enter a whole-number age between ${minAge} and 120.`;
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setProfile({ ...form, name: form.name.trim(), age, height: Number(form.height), weight: Number(form.weight), targetWeight: Number(form.targetWeight) });
    setEditing(false);
    toast.success('Profile updated');
  };

  return <>
    <PageHeading title="My profile" subtitle="Update your details and set goals that work for you."><Button onClick={open}><Pencil /> Edit profile</Button></PageHeading>
    <div className="mb-6 flex flex-wrap items-center gap-6 border-b pb-8">
      <div className="avatar-lg-wrap">
        <div className="avatar-lg">{profile.avatar ? <img src={profile.avatar} alt="Your profile picture" /> : <span>{initials(profile.name)}</span>}</div>
        <button type="button" className="avatar-camera" title="Change profile picture" aria-label="Change profile picture" onClick={() => file.current?.click()}><Camera size={15} /></button>
        {profile.avatar && <button type="button" className="avatar-remove" title="Remove profile picture" aria-label="Remove profile picture" onClick={() => setConfirmRemovePhoto(true)}><Trash2 size={14} /></button>}
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={photo} />
      </div>
      <div><h2 className="text-2xl font-semibold">{profile.name}</h2><p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Mail size={14} />{profile.email}</p><span className="pill mt-3"><CheckCircle2 size={11} className="mr-1" /> Wellness explorer</span></div>
    </div>
    <div className="two-col">
      <Panel title="Personal information"><dl>{[['Full name', profile.name], ['Email', profile.email], ['Age', `${profile.age} years`], ['Gender', profile.gender], ['Height', `${profile.height} cm`], ['Current weight', `${profile.weight} kg`], ['Target weight', `${profile.targetWeight} kg`]].map(([label, value]) => <div className="setting-row" key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{value}</dd></div>)}</dl></Panel>
      <div className="grid gap-5">
        <Panel title={<><Target size={17} className="text-primary" /> Your wellness goals</>}><dl>{[['Fitness goal', profile.goal], ['Activity level', profile.activity], ['Dietary preference', profile.diet], ['Allergies', profile.allergies || 'None'], ['Foods to avoid', profile.exclusions || 'None'], ['Health concerns', profile.concerns || 'None']].map(([label, value]) => <div className="setting-row" key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="max-w-[60%] text-right text-sm font-medium">{value}</dd></div>)}</dl></Panel>
        <div className="welcome-banner mb-0"><div><Leaf className="mb-3 text-primary" /><h2>Your progress, at your own pace.</h2><p>Your healthiest self is built one day at a time.</p></div></div>
      </div>
    </div>
    <Modal open={editing} onClose={() => setEditing(false)} title="Edit your profile">
      <form onSubmit={save} noValidate>
        <div className="form-grid">
          <Field full label="Full name" name="name" value={form.name} onChange={change} required error={errors.name} />
          <Field full label="Email" name="email" type="email" value={form.email} onChange={change} required error={errors.email} />
          <Field label="Age" name="age" type="number" min={minAge} max={120} step={1} value={form.age} onChange={change} required error={errors.age} hint={`Minimum age is ${minAge}.`} />
          <Field label="Gender" name="gender" options={GENDER_OPTIONS} value={form.gender} onChange={change} />
          {[['height', 'Height (cm)', 50, 250], ['weight', 'Weight (kg)', 1, 500], ['targetWeight', 'Target weight (kg)', 1, 500]].map(([name, label, min, max]) => <Field key={name} name={name} label={label} type="number" min={min} max={max} step="any" value={form[name]} onChange={change} required />)}
          <Field label="Fitness goal" name="goal" value={form.goal} onChange={change} options={GOAL_OPTIONS} />
          <Field label="Activity level" name="activity" value={form.activity} onChange={change} options={ACTIVITY_OPTIONS} />
          <Field label="Dietary preference" name="diet" value={form.diet} onChange={change} options={DIET_OPTIONS} />
          <Field label="Allergies" name="allergies" value={form.allergies || ''} onChange={change} placeholder="e.g., Peanuts, Dairy" hint="Separate with commas." />
          <Field full label="Foods to avoid" name="exclusions" value={form.exclusions || ''} onChange={change} placeholder="e.g., mushrooms, brinjal" />
          <Field label="Health concerns" name="concerns" type="textarea" value={form.concerns} onChange={change} full />
        </div>
        <FormActions onCancel={() => setEditing(false)} />
      </form>
    </Modal>
    <Modal open={confirmRemovePhoto} onClose={() => setConfirmRemovePhoto(false)} title="Remove profile picture?" description="Your profile will show your initials instead. This change will be saved to your account.">
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => setConfirmRemovePhoto(false)}>Cancel</Button><Button type="button" variant="destructive" onClick={removePhoto}><Trash2 size={15} /> Remove picture</Button></div>
    </Modal>
  </>;
}
