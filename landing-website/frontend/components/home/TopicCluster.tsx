'use client'

import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function TopicCluster() {
  const { locale } = useI18n()

  const copy =
    locale === 'zh'
      ? {
          badge: '研究覆盖',
          title: '数字货币期权专题',
          cta: '查看完整数字货币期权指南',
          dataTitle: '机构期权产品',
          dataSubtitle: '围绕大宗询价和机构期权执行构建的产品入口。',
          items: [
            {
              title: '数字货币期权',
              desc: '专业交易台读取 OI、IV、Skew 和到期结构的核心视角。',
              href: '/crypto-options',
            },
            {
              title: '比特币期权',
              desc: '聚焦 BTC 期权 OI、近端到期压力和波动率状态。',
              href: '/bitcoin-options',
            },
            {
              title: '以太坊期权',
              desc: '聚焦 ETH 期权 IV、Skew、活跃 Strike 和结构差异。',
              href: '/ethereum-options',
            },
            {
              title: '机构期权 RFQ',
              desc: '把机构数字货币期权的大宗执行、RFQ 和多腿结构讲清楚。',
              href: '/institutional-crypto-options',
            },
          ],
          dataItems: [
            {
              title: '期权大宗交易询价',
              desc: '机构期权的大宗询价、单腿多腿和自定义结构入口。',
              href: '/institutional/options-block-trading',
            },
            {
              title: '机构期权执行',
              desc: '把工作流、风控门和入场价格带收敛成产品说明。',
              href: '/institutional-crypto-execution',
            },
          ],
        }
      : {
          badge: 'Research Coverage',
          title: 'Crypto Options Coverage',
          cta: 'Open the full crypto options guide',
          dataTitle: 'Institutional Options Product',
          dataSubtitle: 'A consolidated product path for block-trading RFQs and institutional options execution.',
          items: [
            {
              title: 'Crypto Options',
              desc: 'Core coverage on how professional desks read OI, IV, skew and expiry structure.',
              href: '/crypto-options',
            },
            {
              title: 'Bitcoin Options',
              desc: 'Focused coverage of BTC options OI, front-expiry pressure and volatility context.',
              href: '/bitcoin-options',
            },
            {
              title: 'Ethereum Options',
              desc: 'Focused coverage of ETH options IV, skew, active strikes and structure differences.',
              href: '/ethereum-options',
            },
            {
              title: 'Institutional RFQ',
              desc: 'Explains institutional crypto options RFQ, block trading and multi-leg execution.',
              href: '/institutional-crypto-options',
            },
          ],
          dataItems: [
            {
              title: 'Block Trading RFQ',
              desc: 'Institutional inquiry for single-leg, multi-leg, and custom option structures.',
              href: '/institutional/options-block-trading',
            },
            {
              title: 'Institutional Options Execution',
              desc: 'Product brief for workflow, risk gate, and entry bands.',
              href: '/institutional-crypto-execution',
            },
          ],
        }

  return (
    <section className="section relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-1/4 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-10 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="container-main relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
            {copy.badge}
          </div>
          <h2 className="section-title mt-5 text-gradient">{copy.title}</h2>
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {copy.items.map((item, index) => (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
            >
              <Link
                href={item.href}
                className="group block h-full rounded-[1.5rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-6 transition-colors hover:border-primary/50"
              >
                <h3 className="text-xl font-bold text-text-primary">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-text-secondary">{item.desc}</p>
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary-light transition-all group-hover:gap-3">
                  <span>{locale === 'zh' ? '查看页面' : 'Open page'}</span>
                  <ArrowRight size={14} />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href="/crypto-options" className="btn-secondary inline-flex items-center gap-2 px-6 py-3.5">
            <span>{copy.cta}</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-16 rounded-[2rem] border border-border-primary bg-[linear-gradient(135deg,rgba(6,16,11,0.88),rgba(9,18,16,0.72))] p-6 md:p-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h3 className="text-2xl font-bold text-text-primary">{copy.dataTitle}</h3>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-text-secondary">{copy.dataSubtitle}</p>
            </div>
            <Link href="/institutional-crypto-execution" className="text-sm font-semibold text-primary-light hover:text-primary">
              {locale === 'zh' ? '查看执行数据入口' : 'Open execution data pages'}
            </Link>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {copy.dataItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-border-secondary bg-black/20 p-5 transition-colors hover:border-primary/50"
              >
                <h4 className="text-lg font-bold text-text-primary">{item.title}</h4>
                <p className="mt-3 text-sm leading-7 text-text-secondary">{item.desc}</p>
                <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-light transition-all group-hover:gap-3">
                  <span>{locale === 'zh' ? '查看页面' : 'Open page'}</span>
                  <ArrowRight size={14} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
