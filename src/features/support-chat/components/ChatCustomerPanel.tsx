import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { format } from 'date-fns'
import { Ban, CalendarDays, Copy, CreditCard, ExternalLink, HandCoins, Image as ImageIcon, Mail, MessageCircle, Phone, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import type { ChatCustomer } from '../api/support-chat.api'
import type { ShownMessage } from '../api/useChatThread'
import { displayName } from '../utils/chat-meta'
import { CustomerAvatar } from './ChatList'

const inr = (n: number | undefined) => `₹${Number(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

/** Who the customer is, at a glance, beside the conversation. */
export function ChatCustomerPanel({ customer, messages }: { customer: ChatCustomer; waitingSince: string | null; messages: ShownMessage[] }) {
  const name = displayName(customer.name, customer.mobile)
  const photos = useMemo(() => messages.filter((m) => m.imageUrl).slice(-6).reverse(), [messages])
  const fromThem = messages.filter((m) => m.from === 'USER').length
  const fromUs = messages.filter((m) => m.from === 'ADMIN').length

  const copy = (v: string, what: string) => {
    void navigator.clipboard.writeText(v).then(() => toast.success(`${what} copied`))
  }

  return (
    <div className="flex h-full w-[300px] flex-col overflow-y-auto bg-muted/20">
      <div className="relative overflow-hidden px-5 pb-5 pt-7 text-center">
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-br from-emerald-400/30 via-teal-400/20 to-sky-500/20" aria-hidden />
        <div className="relative flex justify-center"><CustomerAvatar id={customer.userId} name={customer.name} mobile={customer.mobile} avatar={customer.avatar} size={76} ring /></div>
        <p className="relative mt-3 text-base font-bold text-foreground">{name}</p>
        {customer.joinedAt && <p className="relative text-xs text-muted-foreground">Customer since {format(new Date(customer.joinedAt), 'MMM yyyy')}</p>}
        {customer.banned && (
          <span className="relative mt-2 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            <Ban className="h-3 w-3" /> Blocked — can't open the app
          </span>
        )}
      </div>

      <div className="space-y-1 px-3">
        {customer.mobile && (
          <Row icon={Phone} label={`+91 ${customer.mobile}`}>
            <a href={`tel:+91${customer.mobile}`} className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground" title="Call"><Phone className="h-3.5 w-3.5" /></a>
            <button type="button" onClick={() => copy(customer.mobile!, 'Number')} className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground" title="Copy"><Copy className="h-3.5 w-3.5" /></button>
          </Row>
        )}
        {customer.email && customer.email.includes('@') && (
          <Row icon={Mail} label={customer.email}>
            <button type="button" onClick={() => copy(customer.email!, 'Email')} className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground" title="Copy"><Copy className="h-3.5 w-3.5" /></button>
          </Row>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 p-3">
        <Stat icon={CreditCard} label="Cards bought" value={String(customer.cardsBought ?? 0)} tone="from-orange-400 to-rose-500" />
        <Stat icon={Wallet} label="Spent" value={inr(customer.totalSpent)} tone="from-emerald-400 to-teal-600" />
        <Stat icon={HandCoins} label="Redemptions" value={String(customer.redemptions ?? 0)} tone="from-sky-400 to-indigo-600" />
        <Stat icon={MessageCircle} label="Messages" value={`${fromThem} · ${fromUs}`} hint="theirs · ours" tone="from-violet-500 to-fuchsia-600" />
      </div>
      {customer.lastPurchaseAt && (
        <p className="flex items-center gap-1.5 px-4 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" /> Last bought a card {format(new Date(customer.lastPurchaseAt), 'd MMM yyyy')}</p>
      )}

      {photos.length > 0 && (
        <div className="p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground"><ImageIcon className="h-3.5 w-3.5" /> Photos in this chat</p>
          <div className="grid grid-cols-3 gap-1.5">
            {photos.map((p) => (
              <a key={p.id} href={resolveImageUrl(p.imageUrl) ?? '#'} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-lg bg-muted">
                <img src={resolveImageUrl(p.imageUrl) ?? ''} alt="" className="h-full w-full object-cover transition-transform hover:scale-105" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto p-3">
        <Link to="/users/$userId" params={{ userId: String(customer.userId) }} search={{ tab: undefined }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-3 py-2.5 text-xs font-semibold text-background hover:opacity-90">
          Open customer dashboard <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}

function Row({ icon: Icon, label, children }: { icon: typeof Phone; label: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-background/70">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{label}</span>
      {children}
    </div>
  )
}

function Stat({ icon: Icon, label, value, hint, tone }: { icon: typeof Phone; label: string; value: string; hint?: string; tone: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-2.5">
      <span className={`mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white ${tone}`}><Icon className="h-3.5 w-3.5" /></span>
      <p className="text-sm font-bold text-foreground">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}{hint ? ` (${hint})` : ''}</p>
    </div>
  )
}
