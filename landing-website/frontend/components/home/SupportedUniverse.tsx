'use client'

import { useEffect, useState } from 'react'
import { Database, ShieldCheck } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import Link from '@/components/i18n/LocalizedLink'
import { getEquityOptionUniverse } from '@/lib/market-api'
import type { EquityOptionUniverseResponse } from '@/lib/types/market'

export default function SupportedUniverse() {
  const { locale } = useI18n()
  const [equityUniverse, setEquityUniverse] = useState<EquityOptionUniverseResponse['data']>([])
  const zh = locale === 'zh'
  const equityKlineSymbol = equityUniverse.find((item) => item.kline_available)?.symbol

  useEffect(() => {
    let cancelled = false
    getEquityOptionUniverse()
      .then((response) => {
        if (!cancelled && response.option_chain_verified) {
          setEquityUniverse(response.data)
        }
      })
      .catch(() => {
        if (!cancelled) setEquityUniverse([])
      })
    return () => { cancelled = true }
  }, [])
  const copy = zh
    ? {
        eyebrow: '研究标的覆盖',
        title: '期权研究覆盖范围',
        intro: '覆盖 BTC、ETH 数字货币期权与美股期权研究。',
        cryptoTitle: '数字货币期权',
        cryptoBody: 'BTC、ETH 的公开市场研究覆盖。',
        equityTitle: '美股期权研究',
        equityBody: '覆盖美股主要股票与 ETF 期权研究。',
        optionChain: '期权链',
        cfdTrend: 'CFD 合约走势',
      }
    : {
        eyebrow: 'Research Universe',
        title: 'Options Research Coverage',
        intro: 'Research coverage for BTC and ETH crypto options and US equity options.',
        cryptoTitle: 'Crypto Options',
        cryptoBody: 'Public-market research coverage for BTC and ETH.',
        equityTitle: 'US Equity Options Research',
        equityBody: 'Research coverage for major US stocks and ETF options.',
        optionChain: 'Option chain',
        cfdTrend: 'CFD contract trends',
      }

  return (
    <section className="border-y border-border-primary bg-bg-secondary/30 py-16 sm:py-20">
      <div className="container-main">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase text-primary-light">{copy.eyebrow}</p>
          <h2 className="mt-3 text-3xl font-bold text-text-primary sm:text-4xl">{copy.title}</h2>
          <p className="mt-4 text-base leading-7 text-text-secondary">{copy.intro}</p>
        </div>

        <div className="mt-10 grid gap-px border border-border-primary bg-border-primary lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)]">
          <div className="bg-bg-card p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 shrink-0 text-primary-light" size={20} />
              <div>
                <h3 className="text-lg font-semibold text-text-primary">{copy.cryptoTitle}</h3>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{copy.cryptoBody}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 font-mono text-sm">
              {['BTC', 'ETH'].map((symbol) => (
                <span key={symbol} className="border border-border-secondary bg-bg-secondary px-3 py-2 text-text-primary">{symbol}</span>
              ))}
            </div>
          </div>

          <div className="bg-bg-card p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <ShieldCheck className="mt-0.5 shrink-0 text-success" size={20} />
                <div>
                  <h3 className="text-lg font-semibold text-text-primary">{copy.equityTitle}</h3>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{copy.equityBody}</p>
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {equityUniverse.map((item) => (
                <Link
                  key={item.symbol}
                  href={item.option_data_available === false ? '/us-equity-options' : `/us-equity-options?symbol=${item.symbol}`}
                  className="min-w-0 border border-border-secondary bg-bg-secondary px-3 py-2 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-text-primary">{item.symbol}</span>
                    <span className="font-mono text-[10px] text-text-muted">#{item.rank}</span>
                  </div>
                  {item.option_data_available === false ? <div className="mt-1 text-[10px] text-text-muted">ranked / chain pending</div> : null}
                </Link>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/us-equity-options" className="btn-primary px-4 py-2 text-sm">{copy.optionChain}</Link>
              {equityKlineSymbol ? (
                <Link href={`/crypto-kline-analysis?symbol=${equityKlineSymbol}`} className="btn-secondary px-4 py-2 text-sm">{copy.cfdTrend}</Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
