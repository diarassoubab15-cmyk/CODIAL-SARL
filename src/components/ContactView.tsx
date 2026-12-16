import React, { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import type { QuoteType, SiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import { ShowroomMap } from './ShowroomMap';

interface ContactViewProps {
  settings: SiteSettings;
}

export const ContactView: React.FC<ContactViewProps> = ({ settings }) => {
  const [formType, setFormType] = useState<QuoteType>('devis');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [projectLocation, setProjectLocation] = useState('Bamako');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          projectLocation,
          subject: subject || (formType === 'devis' ? 'Demande de devis' : 'Prise de contact'),
          message,
          type: formType,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Envoi impossible.' });
      } else {
        setFeedback({
          type: 'ok',
          text: 'Votre message a bien été enregistré. L’équipe CODIAL SARL vous répondra rapidement.',
        });
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setFeedback({ type: 'err', text: 'Erreur réseau lors de l’envoi.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
          Contact &amp; Devis
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0B1B36] dark:text-white">
          Contacter {settings.companyName}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Showroom situé à {settings.location}. Appelez-nous, écrivez sur WhatsApp ou envoyez votre
          demande de devis directement ci-dessous.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Direct Channels */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0B1B36] text-white rounded-2xl p-7 space-y-5 border border-white/10">
            <h2 className="font-display text-2xl font-semibold text-white">
              Coordonnées officielles
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#DFBD76] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-white">{settings.companyName}</p>
                  <p className="text-slate-300">{settings.addressDetail}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#DFBD76] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-white">Horaires d’ouverture</p>
                  <p className="text-slate-300">{settings.hours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#DFBD76] mt-1 shrink-0" />
                <div className="space-y-1">
                  <p className="font-semibold text-white">Téléphones</p>
                  <p className="font-mono text-[#DFBD76]">{settings.phone1}</p>
                  <p className="font-mono text-[#DFBD76]">{settings.phone2}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <a
                href={`tel:${settings.phone1.replace(/\s+/g, '')}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-white text-[#0B1B36] text-xs font-semibold hover:bg-slate-100"
              >
                <Phone className="w-4 h-4 text-[#A97E2E]" />
                <span>Appeler 1</span>
              </a>
              <a
                href={`tel:${settings.phone2.replace(/\s+/g, '')}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10"
              >
                <Phone className="w-4 h-4 text-[#DFBD76]" />
                <span>Appeler 2</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp1,
                  `Bonjour CODIAL SARL, je vous contacte depuis votre site web pour un renseignement.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Discuter sur WhatsApp ({settings.phone1})</span>
              </a>
            </div>
          </div>
        </div>

        {/* Contact & Quote Form */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-2xl p-7 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1B36] dark:text-white">
              {formType === 'devis' ? 'Demande de devis' : 'Formulaire de contact'}
            </h2>
            <div className="inline-flex p-1 bg-slate-100 dark:bg-[#13294E] rounded-lg">
              <button
                type="button"
                onClick={() => setFormType('devis')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  formType === 'devis'
                    ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                Demander un devis
              </button>
              <button
                type="button"
                onClick={() => setFormType('contact')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  formType === 'contact'
                    ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                Contact simple
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Votre nom et prénom"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  Téléphone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+223 ..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  Email (optionnel)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  Quartier / Lieu du projet
                </label>
                <input
                  type="text"
                  value={projectLocation}
                  onChange={(e) => setProjectLocation(e.target.value)}
                  placeholder="Ex : Sotuba, Bamako"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Objet</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  formType === 'devis'
                    ? 'Ex : Devis carreaux 60×60 + Pack sanitaire'
                    : 'Ex : Disponibilité showroom'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                Détails de votre besoin *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Précisez les produits, dimensions (ex : 60×60 cm), surfaces en m² ou quantités souhaitées..."
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
              />
            </div>

            {feedback && (
              <p
                className={`text-xs font-medium px-3.5 py-2.5 rounded-lg border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              style={{ backgroundColor: 'var(--codial-primary)' }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4 text-[#DFBD76] dark:text-[#061022]" />
              <span>
                {sending
                  ? 'Envoi en cours...'
                  : formType === 'devis'
                    ? 'Envoyer la demande de devis'
                    : 'Envoyer le message'}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* Google Maps Location */}
      <div className="space-y-4">
        <h2 className="font-display text-3xl font-semibold text-[#0B1B36] dark:text-white">
          Localisation — {settings.location}
        </h2>
        <ShowroomMap settings={settings} />
      </div>
    </div>
  );
};
