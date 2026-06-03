<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

const router = useRouter()
const activeSection = ref('overview')

const toc = [
  { id: 'overview',      label: '1. Overview'                   },
  { id: 'collection',   label: '2. Information We Collect'      },
  { id: 'use',          label: '3. How We Use Your Data'         },
  { id: 'sharing',      label: '4. Data Sharing'                },
  { id: 'retention',    label: '5. Data Retention'              },
  { id: 'security',     label: '6. Data Security'               },
  { id: 'cookies',      label: '7. Cookies & Tracking'          },
  { id: 'rights',       label: '8. Your Rights'                 },
  { id: 'children',     label: '9. Children\'s Privacy'         },
  { id: 'transfers',    label: '10. International Transfers'    },
  { id: 'changes',      label: '11. Policy Changes'             },
  { id: 'contact',      label: '12. Contact & DPO'              },
]

function scrollTo(id: string) {
  activeSection.value = id
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="legal-wrap">
    <nav class="legal-nav">
      <div class="legal-nav-inner">
        <button style="border:none;background:none;cursor:pointer" @click="router.push('/')">
          <KintaLogo :size="32" />
        </button>
        <div class="center" style="gap:8px">
          <RouterLink to="/terms" class="btn btn-ghost btn-sm">Terms of Service</RouterLink>
          <button class="btn btn-primary btn-sm" onclick="window.print()">
            <AppIcon name="download" :size="14" /> Download PDF
          </button>
        </div>
      </div>
    </nav>

    <div class="legal-layout">
      <aside class="legal-toc">
        <div class="legal-toc-inner">
          <div style="font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin-bottom:12px">Contents</div>
          <button v-for="s in toc" :key="s.id" :class="['toc-item', activeSection === s.id ? 'active' : '']" @click="scrollTo(s.id)">
            {{ s.label }}
          </button>
        </div>
      </aside>

      <main class="legal-content">
        <div class="legal-header">
          <div class="legal-chip">Legal</div>
          <h1>Privacy Policy</h1>
          <p class="legal-meta">Last updated: <strong>1 January 2025</strong> · Compliant with Ghana's Data Protection Act, 2012 (Act 843) and Africa Union Convention on Cyber Security</p>
        </div>

        <section id="overview">
          <h2>1. Overview</h2>
          <p>KINTA Commerce OS ("KINTA", "we", "us") is committed to protecting your personal data. This Privacy Policy explains what information we collect, how we use it, who we share it with, and what your rights are — whether you are a buyer, seller, rider, or visitor.</p>
          <div class="legal-callout">
            <AppIcon name="shield" :size="18" style="color:var(--accent);flex:0 0 18px" />
            <span>KINTA is registered with the Data Protection Commission of Ghana (DPC) as a Data Controller under the Data Protection Act, 2012 (Act 843), Registration No. DPC-2025-XXXX.</span>
          </div>
          <p>By using KINTA, you consent to the collection and use of your information as described in this policy. If you disagree with any part, please discontinue use and contact us to close your account.</p>
        </section>

        <section id="collection">
          <h2>2. Information We Collect</h2>
          <h3>2.1 Information You Provide</h3>
          <ul>
            <li><strong>Account registration:</strong> Full name, email address, phone number, password (hashed), role, and location.</li>
            <li><strong>Identity verification (KYC):</strong> Government ID number, ID document scans, selfie/biometric data, date of birth, nationality.</li>
            <li><strong>Seller verification:</strong> Business name, business registration number, TIN, business address, bank account or mobile money details.</li>
            <li><strong>Rider verification:</strong> Driver's licence number, vehicle registration, vehicle type/plate/model, insurance certificate, guarantor name and contact, emergency contact.</li>
            <li><strong>Payment information:</strong> Mobile money numbers, bank account details (stored via our PCI-DSS compliant payment processors — KINTA does not store full card numbers).</li>
            <li><strong>Profile information:</strong> Profile photo, store description, bio, and preferences.</li>
            <li><strong>Communications:</strong> Messages sent through KINTA's in-app chat, support tickets, and dispute filings.</li>
          </ul>
          <h3>2.2 Information Collected Automatically</h3>
          <ul>
            <li><strong>Device information:</strong> IP address, browser type, operating system, device ID, screen resolution.</li>
            <li><strong>Usage data:</strong> Pages visited, search queries, clicks, session duration, and feature usage.</li>
            <li><strong>Location data:</strong> GPS coordinates during rider deliveries and buyer delivery address information.</li>
            <li><strong>Transaction data:</strong> Order history, payment amounts, escrow events, payout records.</li>
            <li><strong>Cookies and similar technologies</strong> (see Section 7).</li>
          </ul>
          <h3>2.3 Information from Third Parties</h3>
          <ul>
            <li>Identity verification results from our KYC partners (e.g., Ghana Card authority, biometric verification services).</li>
            <li>Payment status and transaction confirmation from mobile money providers and banks.</li>
            <li>Fraud signals from our anti-fraud partners.</li>
          </ul>
        </section>

        <section id="use">
          <h2>3. How We Use Your Data</h2>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:16px 0">
            <div v-for="u in [
              { icon:'check',    title:'Service delivery',         desc:'Process orders, manage escrow, coordinate deliveries, and provide the core marketplace experience.' },
              { icon:'shield',   title:'Identity verification',    desc:'Verify your identity and eligibility to use KINTA as a seller, buyer, or rider.' },
              { icon:'dollar',   title:'Payments & payouts',       desc:'Process payments, manage escrow accounts, calculate commissions, and issue payouts to sellers and riders.' },
              { icon:'help',     title:'Dispute resolution',       desc:'Review transaction records, communications, and evidence to resolve disputes fairly.' },
              { icon:'bell',     title:'Notifications',            desc:'Send order updates, payout confirmations, security alerts, and platform announcements.' },
              { icon:'chart',    title:'Analytics & improvement',  desc:'Understand how the platform is used to improve features, fix bugs, and personalise your experience.' },
              { icon:'eye',      title:'Fraud prevention',         desc:'Detect suspicious activity, prevent account takeover, and comply with anti-money laundering regulations.' },
              { icon:'receipt',  title:'Legal compliance',         desc:'Meet obligations under Ghana tax law, AML/KYC regulations, and respond to lawful government requests.' },
            ]" :key="u.title" style="padding:16px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface-2)">
              <div style="font-weight:700;font-size:14px;color:var(--ink);margin-bottom:6px">{{ u.title }}</div>
              <div style="font-size:13px;color:var(--muted);line-height:1.5">{{ u.desc }}</div>
            </div>
          </div>
          <p>We do not sell your personal data to third parties. We do not use your data for intrusive advertising profiling without your explicit consent.</p>
        </section>

        <section id="sharing">
          <h2>4. Data Sharing &amp; Disclosure</h2>
          <h3>4.1 With Other Users</h3>
          <p>To facilitate transactions, we share limited information between buyers, sellers, and riders:</p>
          <ul>
            <li>Buyers see seller store name, ratings, product photos, and business city.</li>
            <li>Sellers see buyer delivery name, address, phone, and order details.</li>
            <li>Riders see pickup and drop-off addresses, buyer name and phone, and package description.</li>
          </ul>
          <h3>4.2 With Service Providers</h3>
          <p>We share data with vetted third-party processors under data processing agreements:</p>
          <ul>
            <li><strong>Payment processors:</strong> Mobile money providers (MTN, Vodafone, AirtelTigo), card processors</li>
            <li><strong>KYC/identity verification:</strong> Approved verification bureaux</li>
            <li><strong>Cloud infrastructure:</strong> AWS / Google Cloud (data hosted in African regions where available)</li>
            <li><strong>Communications:</strong> SMS and email service providers</li>
            <li><strong>Analytics:</strong> Anonymised usage analytics platforms</li>
          </ul>
          <h3>4.3 Legal Disclosure</h3>
          <p>We may disclose your information when required by law, court order, or government authority, including: tax authorities (GRA), law enforcement agencies, the Financial Intelligence Centre (FIC) for AML reporting, and the Data Protection Commission.</p>
          <h3>4.4 Business Transfers</h3>
          <p>In the event of a merger, acquisition, or sale of assets, your data may be transferred to the acquiring entity, subject to equivalent privacy protections.</p>
        </section>

        <section id="retention">
          <h2>5. Data Retention</h2>
          <ul>
            <li><strong>Active accounts:</strong> Data is retained for the lifetime of your account plus 7 years for financial records.</li>
            <li><strong>Closed accounts:</strong> Personal data is anonymised or deleted within 90 days of account closure, except data required for legal compliance (7-year retention for financial/KYC records).</li>
            <li><strong>KYC documents:</strong> Retained for 5 years after account closure per AML regulations.</li>
            <li><strong>Transaction records:</strong> 7 years, in accordance with Ghana's Companies Act and tax requirements.</li>
            <li><strong>Support communications:</strong> 3 years from last interaction.</li>
          </ul>
        </section>

        <section id="security">
          <h2>6. Data Security</h2>
          <p>KINTA implements industry-standard security measures to protect your data:</p>
          <ul>
            <li><strong>Encryption:</strong> All data is encrypted in transit (TLS 1.3) and at rest (AES-256).</li>
            <li><strong>Passwords:</strong> Passwords are hashed using bcrypt and never stored in plaintext.</li>
            <li><strong>Access controls:</strong> Staff access to personal data is role-based and logged.</li>
            <li><strong>Penetration testing:</strong> We conduct annual third-party security audits.</li>
            <li><strong>Incident response:</strong> In the event of a data breach affecting your rights, we will notify you and the Data Protection Commission within 72 hours.</li>
          </ul>
        </section>

        <section id="cookies">
          <h2>7. Cookies &amp; Tracking</h2>
          <p>KINTA uses cookies and similar technologies to operate the platform. Below is a summary:</p>
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-top:12px">
            <thead>
              <tr style="background:var(--surface-2)">
                <th style="text-align:left;padding:10px 14px;border:1px solid var(--border);font-weight:700">Cookie type</th>
                <th style="text-align:left;padding:10px 14px;border:1px solid var(--border);font-weight:700">Purpose</th>
                <th style="text-align:left;padding:10px 14px;border:1px solid var(--border);font-weight:700">Expiry</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in [
                { type:'Essential',    purpose:'Session authentication, CSRF protection, user preferences', expiry:'Session / 30 days' },
                { type:'Functional',   purpose:'Language, currency preference, cart contents', expiry:'90 days' },
                { type:'Analytics',    purpose:'Anonymised usage statistics (no cross-site tracking)', expiry:'12 months' },
                { type:'Security',     purpose:'Fraud detection, bot prevention, device fingerprinting', expiry:'Session' },
              ]" :key="c.type">
                <td style="padding:10px 14px;border:1px solid var(--border-2)"><strong>{{ c.type }}</strong></td>
                <td style="padding:10px 14px;border:1px solid var(--border-2);color:var(--muted)">{{ c.purpose }}</td>
                <td style="padding:10px 14px;border:1px solid var(--border-2);color:var(--muted)">{{ c.expiry }}</td>
              </tr>
            </tbody>
          </table>
          <p style="margin-top:14px">You can manage cookie preferences in your browser settings. Disabling essential cookies will affect your ability to use KINTA.</p>
        </section>

        <section id="rights">
          <h2>8. Your Rights</h2>
          <p>Under Ghana's Data Protection Act 2012 and applicable African data regulations, you have the following rights:</p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
            <div v-for="r in [
              { title:'Right to access',      desc:'Request a copy of all personal data we hold about you.' },
              { title:'Right to correction',  desc:'Request correction of inaccurate or incomplete data.' },
              { title:'Right to erasure',     desc:'Request deletion of your data where there is no legal basis for retention.' },
              { title:'Right to portability', desc:'Receive your data in a machine-readable format.' },
              { title:'Right to object',      desc:'Object to processing based on legitimate interests or direct marketing.' },
              { title:'Right to restrict',    desc:'Request that we limit how we use your data while a dispute is resolved.' },
              { title:'Right to withdraw',    desc:'Withdraw consent at any time where processing is based on consent.' },
            ]" :key="r.title" style="display:flex;gap:14px;padding:12px 14px;border:1px solid var(--border);border-radius:var(--r-sm)">
              <AppIcon name="check" :size="16" style="color:var(--accent);margin-top:2px;flex:0 0 16px" />
              <div>
                <div style="font-weight:700;font-size:14px;color:var(--ink)">{{ r.title }}</div>
                <div style="font-size:13.5px;color:var(--muted);margin-top:2px">{{ r.desc }}</div>
              </div>
            </div>
          </div>
          <p style="margin-top:16px">To exercise any of these rights, contact our Data Protection Officer at <strong>privacy@kinta.africa</strong>. We will respond within <strong>30 days</strong>. You also have the right to lodge a complaint with the Ghana Data Protection Commission at <strong>www.dataprotection.org.gh</strong>.</p>
        </section>

        <section id="children">
          <h2>9. Children's Privacy</h2>
          <p>KINTA is not directed at children under 18 years of age. We do not knowingly collect personal data from children. If you believe we have collected data from a child, please contact <strong>privacy@kinta.africa</strong> immediately and we will delete the information within 72 hours.</p>
        </section>

        <section id="transfers">
          <h2>10. International Data Transfers</h2>
          <p>KINTA may transfer your data to servers or processors located outside Ghana. Where we do so, we ensure adequate protections are in place, including data processing agreements aligned with the AU Convention on Cyber Security and Personal Data Protection, and standard contractual clauses where applicable.</p>
        </section>

        <section id="changes">
          <h2>11. Changes to this Policy</h2>
          <p>We may update this Privacy Policy periodically. Material changes will be notified to you by email and/or in-app notification at least <strong>30 days before</strong> they take effect. Continued use of KINTA after the effective date of changes constitutes your acceptance of the updated policy.</p>
        </section>

        <section id="contact">
          <h2>12. Contact &amp; Data Protection Officer</h2>
          <p>For all privacy-related enquiries, please contact:</p>
          <div class="legal-contact-grid">
            <div class="legal-contact-card">
              <AppIcon name="shield" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">Data Protection Officer</div>
                <div class="muted" style="font-size:13.5px">privacy@kinta.africa</div>
              </div>
            </div>
            <div class="legal-contact-card">
              <AppIcon name="mail" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">General enquiries</div>
                <div class="muted" style="font-size:13.5px">hello@kinta.africa</div>
              </div>
            </div>
            <div class="legal-contact-card">
              <AppIcon name="map" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">Registered address</div>
                <div class="muted" style="font-size:13.5px">Airport City, Accra, Ghana</div>
              </div>
            </div>
          </div>
        </section>

        <div style="padding:32px 0;border-top:1px solid var(--border);margin-top:24px;color:var(--muted);font-size:13px;line-height:1.7">
          <div style="display:inline-flex;align-items:center;gap:6px;vertical-align:middle"><KintaLogo :size="18" icon-only /></div>
          © 2025 KINTA Commerce OS. This Privacy Policy was last updated on 1 January 2025.
          <RouterLink to="/terms" style="color:var(--accent);font-weight:600;margin-left:12px">Terms of Service →</RouterLink>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.legal-wrap { min-height: 100vh; background: var(--bg); font-family: var(--font); }
.legal-nav { position: sticky; top: 0; z-index: 50; background: rgba(255,255,255,.95); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
.legal-nav-inner { max-width: 1200px; margin: 0 auto; padding: 14px 32px; display: flex; align-items: center; justify-content: space-between; }
.legal-brand { font-family: var(--font-head); font-weight: 800; font-size: 20px; color: var(--ink); }
.legal-layout { max-width: 1200px; margin: 0 auto; padding: 32px; display: grid; grid-template-columns: 240px 1fr; gap: 40px; align-items: start; }
.legal-toc { position: sticky; top: 80px; }
.legal-toc-inner { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r); padding: 18px; }
.toc-item { display: block; width: 100%; text-align: left; border: none; background: none; cursor: pointer; padding: 7px 10px; border-radius: 8px; font-size: 13px; color: var(--muted); font-weight: 500; line-height: 1.4; transition: .14s; }
.toc-item:hover { background: var(--surface-2); color: var(--ink); }
.toc-item.active { background: var(--green-soft); color: var(--accent); font-weight: 700; }
.legal-content { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 48px 52px; }
.legal-header { margin-bottom: 40px; padding-bottom: 32px; border-bottom: 1px solid var(--border-2); }
.legal-chip { display: inline-block; background: var(--green-soft); color: var(--accent); font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; padding: 5px 14px; border-radius: 20px; margin-bottom: 14px; }
.legal-header h1 { font-size: 34px; font-weight: 800; font-family: var(--font-head); color: var(--ink); margin: 0 0 10px; letter-spacing: -.02em; }
.legal-meta { color: var(--muted); font-size: 14px; margin: 0; }
section { margin-bottom: 40px; scroll-margin-top: 90px; }
section h2 { font-size: 21px; font-weight: 800; font-family: var(--font-head); color: var(--ink); margin: 0 0 16px; padding-bottom: 10px; border-bottom: 2px solid var(--border); }
section h3 { font-size: 15.5px; font-weight: 700; color: var(--ink-2); margin: 20px 0 10px; }
section p { font-size: 14.5px; line-height: 1.8; color: var(--ink-2); margin: 0 0 12px; }
section ul { padding-left: 22px; margin: 10px 0 12px; }
section li { font-size: 14.5px; line-height: 1.8; color: var(--ink-2); margin-bottom: 4px; }
.legal-callout { display: flex; align-items: flex-start; gap: 12px; background: var(--green-soft); border-left: 3px solid var(--accent); border-radius: 0 var(--r-sm) var(--r-sm) 0; padding: 14px 16px; font-size: 14px; color: var(--ink-2); line-height: 1.6; margin: 16px 0; }
.legal-contact-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 14px; margin-top: 12px; }
.legal-contact-card { display: flex; align-items: flex-start; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: var(--r-sm); background: var(--surface-2); }
@media (max-width: 900px) { .legal-layout { grid-template-columns: 1fr; } .legal-toc { position: static; } .legal-content { padding: 28px 24px; } .legal-contact-grid { grid-template-columns: 1fr; } }
@media print { .legal-nav,.legal-toc { display: none; } .legal-layout { grid-template-columns: 1fr; padding: 0; } .legal-content { border: none; padding: 0; } }
</style>
