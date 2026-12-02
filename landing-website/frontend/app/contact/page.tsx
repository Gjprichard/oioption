'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { Mail, MessageCircle, Send, CheckCircle, User, FileText } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

export default function ContactPage() {
  const { t, messages, localeTag } = useI18n()
  const contact = messages.contact
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    company: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)

  useEffect(() => {
    setStartedAt(Date.now())
  }, [])

  const validate = () => {
    if (!formData.name || formData.name.trim().length < 2) return contact.form.validation.name
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) return contact.form.validation.email
    if (!formData.subject) return contact.form.validation.subject
    if (!formData.message || formData.message.trim().length < 10) return contact.form.validation.message
    if (formData.company) return contact.form.validation.spam
    if (startedAt && Date.now() - startedAt < 2000) return contact.form.validation.tooFast
    return ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    setError('')
    setIsSubmitting(true)

    try {
      const res = await fetch(`${apiBase}/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': localeTag,
        },
        body: JSON.stringify(formData),
      })

      const result = await res.json().catch(() => null)
      if (!res.ok) {
        const detail = result?.detail || result?.message
        throw new Error(detail || contact.form.validation.submitError)
      }
      if (result?.success === false) {
        throw new Error(result?.message || contact.form.validation.submitError)
      }

      setIsSubmitted(true)
      setError('')
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : contact.form.validation.submitError
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <main className="min-h-screen">
      <Header />
      
      <div className="pt-24 pb-16">
        <div className="container-main">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gradient mb-4">
            {contact.title}
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            {contact.subtitle}
            </p>
            <p className="text-sm text-text-muted mt-3">
              {t('contact.todoNotice')}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Contact Methods */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-6"
            >
            <h2 className="text-xl font-bold text-text-primary mb-6">{contact.methods.title}</h2>
              
              {/* Email */}
              <a 
                href={`mailto:${contact.methods.emailAddress}`}
                className="card block hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 p-3">
                    <Mail className="w-full h-full text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-primary">{contact.methods.emailTitle}</h3>
                    <p className="text-primary-light text-sm mt-1 hover:underline">{contact.methods.emailAddress}</p>
                    <p className="text-text-muted text-xs mt-1">{contact.methods.emailSla}</p>
                  </div>
                </div>
              </a>

              {/* Telegram */}
              <a 
                href="https://t.me/heideger_support"
                target="_blank"
                rel="noopener noreferrer"
                className="card block hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 p-3">
                    <MessageCircle className="w-full h-full text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-primary">{contact.methods.tgTitle}</h3>
                    <p className="text-primary-light text-sm mt-1 hover:underline">{contact.methods.tgHandle}</p>
                    <p className="text-text-muted text-xs mt-1">{contact.methods.tgSla}</p>
                  </div>
                </div>
              </a>

              {/* Working Hours */}
              <div className="card">
                <h3 className="font-semibold text-text-primary mb-3">{contact.methods.hoursTitle}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">{contact.methods.weekday}</span>
                    <span className="text-text-primary">{contact.methods.weekdayTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">{contact.methods.weekend}</span>
                    <span className="text-text-primary">{contact.methods.weekendTime}</span>
                  </div>
                  <p className="text-text-muted text-xs mt-2">
                    {contact.methods.timezone}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="md:col-span-2"
            >
              <div className="card">
                {isSubmitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-12"
                  >
                    <CheckCircle size={64} className="text-call mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-text-primary mb-2">
                  {contact.form.successTitle}
                    </h3>
                    <p className="text-text-secondary">
                  {contact.form.successDesc}
                    </p>
                    <button
                      onClick={() => {
                        setIsSubmitted(false)
                        setFormData({ name: '', email: '', subject: '', message: '', company: '' })
                      }}
                      className="btn-secondary mt-6"
                    >
                  {contact.form.newMessage}
                    </button>
                  </motion.div>
                ) : (
                  <>
                <h2 className="text-xl font-bold text-text-primary mb-6">{contact.form.title}</h2>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-4 p-3 rounded-lg bg-error/10 border border-error/30 text-error text-sm"
                      >
                        {error}
                      </motion.div>
                    )}
                    
                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div className="grid md:grid-cols-2 gap-5">
                        {/* Name */}
                        <div>
                          <label className="block text-sm font-medium text-text-secondary mb-2">
                          {contact.form.labels.name}
                          </label>
                          <div className="relative">
                            <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                            <input
                              type="text"
                              name="name"
                              value={formData.name}
                              onChange={handleChange}
                              required
                            placeholder={contact.form.placeholders.name}
                              className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none transition-colors"
                            />
                          </div>
                        </div>

                        {/* Email */}
                        <div>
                          <label className="block text-sm font-medium text-text-secondary mb-2">
                          {contact.form.labels.email}
                          </label>
                          <div className="relative">
                            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                            <input
                              type="email"
                              name="email"
                              value={formData.email}
                              onChange={handleChange}
                              required
                            placeholder={contact.form.placeholders.email}
                              className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Subject */}
                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                        {contact.form.labels.subject}
                        </label>
                        <div className="relative">
                          <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                          <select
                            name="subject"
                            value={formData.subject}
                            onChange={handleChange}
                            required
                            className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary focus:border-primary focus:outline-none transition-colors appearance-none cursor-pointer"
                          >
                          <option value="">{contact.form.placeholders.subject}</option>
                          {contact.form.subjectOptions.map((opt: any) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                          </select>
                        </div>
                      </div>

                      {/* Message */}
                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                        {contact.form.labels.message}
                        </label>
                        <textarea
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          required
                          rows={5}
                        placeholder={contact.form.placeholders.message}
                          className="w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none transition-colors resize-none"
                        />
                      </div>

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="btn-primary w-full py-3 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            {contact.form.submitting}
                          </>
                        ) : (
                          <>
                            {contact.form.submit}
                            <Send size={18} />
                          </>
                        )}
                      </button>
                      <input
                        type="text"
                        name="company"
                        value={formData.company}
                        onChange={handleChange}
                        className="hidden"
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
      
      <Footer />
    </main>
  )
}
