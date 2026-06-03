<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

const router     = useRouter()
const activeSection = ref('introduction')

const toc = [
  { id: 'introduction',   label: '1. Introduction'              },
  { id: 'eligibility',    label: '2. Eligibility'               },
  { id: 'accounts',       label: '3. User Accounts'             },
  { id: 'seller-terms',   label: '4. Seller Terms'              },
  { id: 'buyer-terms',    label: '5. Buyer Terms'               },
  { id: 'rider-terms',    label: '6. Rider / Courier Terms'     },
  { id: 'escrow',         label: '7. Escrow & Payments'         },
  { id: 'prohibited',     label: '8. Prohibited Items'          },
  { id: 'disputes',       label: '9. Dispute Resolution'        },
  { id: 'ip',             label: '10. Intellectual Property'    },
  { id: 'liability',      label: '11. Limitation of Liability'  },
  { id: 'termination',    label: '12. Termination'              },
  { id: 'governing-law',  label: '13. Governing Law'            },
  { id: 'contact',        label: '14. Contact'                  },
]

function scrollTo(id: string) {
  activeSection.value = id
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="legal-wrap">
    <!-- Navbar -->
    <nav class="legal-nav">
      <div class="legal-nav-inner">
        <button style="border:none;background:none;cursor:pointer" @click="router.push('/')">
          <KintaLogo :size="32" />
        </button>
        <div class="center" style="gap:8px">
          <RouterLink to="/privacy" class="btn btn-ghost btn-sm">Privacy Policy</RouterLink>
          <button class="btn btn-primary btn-sm" onclick="window.print()">
            <AppIcon name="download" :size="14" /> Download PDF
          </button>
        </div>
      </div>
    </nav>

    <div class="legal-layout">
      <!-- Sidebar TOC -->
      <aside class="legal-toc">
        <div class="legal-toc-inner">
          <div style="font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin-bottom:12px">Contents</div>
          <button
            v-for="s in toc"
            :key="s.id"
            :class="['toc-item', activeSection === s.id ? 'active' : '']"
            @click="scrollTo(s.id)"
          >{{ s.label }}</button>
        </div>
      </aside>

      <!-- Main content -->
      <main class="legal-content">
        <div class="legal-header">
          <div class="legal-chip">Legal</div>
          <h1>Terms of Service</h1>
          <p class="legal-meta">Last updated: <strong>1 January 2025</strong> · Effective immediately upon registration</p>
        </div>

        <!-- 1 -->
        <section id="introduction">
          <h2>1. Introduction</h2>
          <p>Welcome to <strong>KINTA Commerce OS</strong> ("KINTA", "we", "us", or "our"). KINTA is an integrated commerce platform that connects sellers, buyers, riders, and administrators across Africa. By accessing or using any part of the KINTA platform — including our web application, mobile application, APIs, or any related services — you agree to be bound by these Terms of Service ("Terms").</p>
          <p>Please read these Terms carefully before creating an account. If you do not agree to these Terms, you must not access or use the KINTA platform.</p>
          <div class="legal-callout">
            <AppIcon name="shield" :size="18" style="color:var(--accent);flex:0 0 18px" />
            <span>KINTA operates under the laws of the Republic of Ghana and is registered as a technology commerce company providing marketplace infrastructure, digital payments, and logistics coordination.</span>
          </div>
        </section>

        <!-- 2 -->
        <section id="eligibility">
          <h2>2. Eligibility</h2>
          <p>You must meet the following requirements to create a KINTA account:</p>
          <ul>
            <li>You are at least <strong>18 years of age</strong> (or the age of legal majority in your jurisdiction, whichever is higher).</li>
            <li>You have the legal capacity to enter into a binding contract.</li>
            <li>You are a resident of, or conduct business in, an African country or territory served by KINTA.</li>
            <li>You have not been previously suspended or removed from the KINTA platform.</li>
            <li>Your use of KINTA does not violate any applicable law or regulation.</li>
          </ul>
          <p>For <strong>Seller accounts</strong>, you additionally represent that you are legally entitled to sell the goods or services you list, hold any required business licences or permits, and are registered or eligible to be registered for tax purposes in your jurisdiction.</p>
          <p>For <strong>Rider / Courier accounts</strong>, you additionally represent that you hold a valid driving licence applicable to your registered vehicle class, your vehicle is roadworthy and properly insured, and you are physically fit and able to perform delivery work.</p>
        </section>

        <!-- 3 -->
        <section id="accounts">
          <h2>3. User Accounts &amp; Registration</h2>
          <h3>3.1 Account Creation</h3>
          <p>To access KINTA's full features, you must register an account and choose a role: <strong>Buyer</strong>, <strong>Seller</strong>, or <strong>Rider</strong>. You agree to provide accurate, current, and complete information during registration and to keep this information up to date.</p>
          <h3>3.2 Identity Verification (KYC)</h3>
          <p>KINTA applies Know Your Customer (KYC) procedures in accordance with Ghana's Anti-Money Laundering Act, 2020 (Act 1044) and the Bank of Ghana's payment system directives. This may require you to submit:</p>
          <ul>
            <li>A government-issued photo ID (Ghana Card, Passport, or National ID Card)</li>
            <li>A selfie or live photo for biometric matching</li>
            <li>Proof of address (utility bill, bank statement, or tenancy agreement)</li>
            <li>For sellers: business registration documents, TIN certificate</li>
            <li>For riders: driver's licence, vehicle registration, insurance certificate</li>
          </ul>
          <p>Accounts that fail KYC verification may be restricted or suspended pending investigation.</p>
          <h3>3.3 Account Security</h3>
          <p>You are responsible for maintaining the confidentiality of your login credentials. You must notify KINTA immediately at <strong>security@kinta.africa</strong> if you suspect any unauthorised use of your account. KINTA will not be liable for any loss resulting from unauthorised use of your account if you failed to protect your credentials.</p>
          <h3>3.4 One Account Per Person</h3>
          <p>Each individual may hold only one account per role type. Creating multiple accounts to circumvent suspensions, limits, or policies is prohibited and may result in permanent banning of all associated accounts.</p>
        </section>

        <!-- 4 -->
        <section id="seller-terms">
          <h2>4. Seller Terms</h2>
          <h3>4.1 Listing Requirements</h3>
          <p>As a seller on KINTA, you agree that all product listings must:</p>
          <ul>
            <li>Accurately describe the item, including condition, dimensions, weight, and all material features.</li>
            <li>Display accurate pricing inclusive of all fees (excluding delivery, which is itemised separately).</li>
            <li>Include clear, unedited photographs of the actual product being sold.</li>
            <li>Comply with all applicable consumer protection laws in Ghana and your target country.</li>
            <li>Not infringe upon any third-party intellectual property rights.</li>
          </ul>
          <h3>4.2 Seller Fees &amp; Commission</h3>
          <p>KINTA charges a platform commission on each successful sale. The commission rate is determined by your subscription plan:</p>
          <ul>
            <li><strong>Free Plan:</strong> 5% commission per sale</li>
            <li><strong>Starter Plan:</strong> 3.5% commission per sale</li>
            <li><strong>Pro Plan:</strong> 2.5% commission per sale</li>
            <li><strong>Enterprise Plan:</strong> Negotiated rate</li>
          </ul>
          <h3>4.3 Seller Obligations</h3>
          <p>You must fulfil orders within the processing time stated in your listing. Repeated failure to fulfil orders, shipping delays beyond 3 business days without buyer notification, or maintaining a seller rating below 3.5 stars may result in account suspension.</p>
          <h3>4.4 Returns &amp; Refunds</h3>
          <p>You must honour KINTA's standard 7-day return policy for defective, misrepresented, or undelivered items. Refund processing is managed through the KINTA escrow system and is binding on both parties once a dispute has been resolved by KINTA's resolution team.</p>
          <h3>4.5 Verification &amp; Approval</h3>
          <p>New seller accounts are reviewed by KINTA's seller onboarding team. Verification typically takes 24–72 hours. During this period, you may set up your store but cannot process live transactions. You will receive an email notification upon approval or rejection with reasons.</p>
        </section>

        <!-- 5 -->
        <section id="buyer-terms">
          <h2>5. Buyer Terms</h2>
          <h3>5.1 Escrow Protection</h3>
          <p>All purchases made through KINTA are protected by our escrow system. Upon payment, funds are held securely and only released to the seller after you confirm satisfactory delivery. You have <strong>48 hours</strong> after marked delivery to raise a dispute before funds are automatically released.</p>
          <h3>5.2 Buyer Obligations</h3>
          <p>As a buyer, you agree to:</p>
          <ul>
            <li>Provide accurate delivery addresses and be available to receive orders.</li>
            <li>Pay the full amount displayed at checkout, including applicable delivery fees.</li>
            <li>Not misuse the dispute system to delay payments for legitimate deliveries.</li>
            <li>Rate completed transactions honestly to maintain marketplace integrity.</li>
          </ul>
          <h3>5.3 Order Cancellation</h3>
          <p>Orders may be cancelled within 1 hour of placement at no charge. After 1 hour, cancellations are subject to the seller's cancellation policy. Once an item has been shipped, cancellations are processed as returns.</p>
          <h3>5.4 Wallet</h3>
          <p>Your KINTA Wallet balance may be used to pay for purchases, receive refunds, and accept cashback rewards. Wallet funds are non-transferable to third parties outside the KINTA ecosystem unless you request a withdrawal to a linked mobile money or bank account.</p>
        </section>

        <!-- 6 -->
        <section id="rider-terms">
          <h2>6. Rider / Courier Terms</h2>
          <h3>6.1 Independent Contractor Status</h3>
          <p>Riders on the KINTA platform are <strong>independent contractors</strong>, not employees of KINTA. You set your own hours, accept or decline jobs at your discretion, and are solely responsible for your vehicle maintenance, fuel, insurance, and tax obligations.</p>
          <h3>6.2 Rider Obligations</h3>
          <ul>
            <li>Maintain a valid driver's licence and vehicle insurance at all times.</li>
            <li>Accept job assignments within a reasonable response time (30 minutes).</li>
            <li>Handle all packages with care; you are liable for goods damaged through negligence.</li>
            <li>Maintain a minimum delivery rating of <strong>4.0 stars</strong>.</li>
            <li>Report any incidents, accidents, or theft immediately via the KINTA app.</li>
            <li>Wear the KINTA rider vest/badge when on active deliveries where provided.</li>
          </ul>
          <h3>6.3 Earnings &amp; Payouts</h3>
          <p>Rider earnings are calculated per completed delivery based on distance, package type, and zone. Bonuses apply for peak hours, high-value deliveries, and sustained high ratings. Payouts are processed daily to your registered MoMo or bank account, subject to a minimum withdrawal threshold of GH₵10.</p>
          <h3>6.4 Verification Requirements</h3>
          <p>Before being approved as a KINTA rider, you must provide:</p>
          <ul>
            <li>Valid Ghana Card or Passport (front and back)</li>
            <li>Valid Driver's Licence appropriate for your vehicle class</li>
            <li>Vehicle registration certificate</li>
            <li>Comprehensive or third-party motor insurance certificate</li>
            <li>A guarantor's details (name, ID number, contact, relationship)</li>
            <li>A live selfie for biometric verification</li>
          </ul>
          <p>Rider applications are reviewed within <strong>48–96 hours</strong>. KINTA reserves the right to conduct background checks through authorised agencies.</p>
          <h3>6.5 Deactivation</h3>
          <p>KINTA may deactivate a rider's account for: sustained low ratings, failure to complete accepted deliveries, evidence of package tampering or theft, expired documents, or any violation of these Terms. Deactivated riders may appeal within 14 days.</p>
        </section>

        <!-- 7 -->
        <section id="escrow">
          <h2>7. Escrow &amp; Payments</h2>
          <h3>7.1 How Escrow Works</h3>
          <p>KINTA's escrow service temporarily holds buyer funds during the delivery period. Funds are held in a licensed payment account and are not commingled with KINTA's operating funds.</p>
          <ul>
            <li><strong>Buyer pays → Escrow holds → Rider delivers → Buyer confirms → Seller receives</strong></li>
          </ul>
          <h3>7.2 Accepted Payment Methods</h3>
          <p>KINTA accepts: MTN Mobile Money, Vodafone Cash, AirtelTigo Money, Visa / Mastercard debit and credit cards, KINTA Wallet balance. Additional methods are added as partnerships are established.</p>
          <h3>7.3 Currency</h3>
          <p>Transactions are processed in the local currency of the buyer's registered country. Multi-currency display is available for reference purposes only; actual charges are in local currency using the prevailing exchange rate at time of payment.</p>
          <h3>7.4 Taxes</h3>
          <p>KINTA may be required to collect and remit VAT (Value Added Tax) on applicable transactions in accordance with Ghana Revenue Authority requirements. The applicable tax rate is displayed at checkout where relevant.</p>
        </section>

        <!-- 8 -->
        <section id="prohibited">
          <h2>8. Prohibited Items &amp; Activities</h2>
          <p>The following items and activities are strictly prohibited on the KINTA platform:</p>
          <h3>8.1 Prohibited Items</h3>
          <ul>
            <li>Illegal weapons, firearms, and ammunition</li>
            <li>Controlled substances, narcotics, and illegal drugs</li>
            <li>Counterfeit, fake, or replica goods misrepresented as authentic</li>
            <li>Stolen property</li>
            <li>Obscene or child-exploitative material</li>
            <li>Live animals without valid permits</li>
            <li>Hazardous materials not approved for standard shipping</li>
            <li>Currency, bonds, or negotiable financial instruments</li>
          </ul>
          <h3>8.2 Prohibited Activities</h3>
          <ul>
            <li>Conducting transactions outside the KINTA platform to evade fees or escrow</li>
            <li>Manipulating ratings, reviews, or listings</li>
            <li>Impersonating another person or business</li>
            <li>Using automated tools (bots) to scrape data or place bulk orders</li>
            <li>Money laundering or facilitating financial crimes</li>
            <li>Harassment, threats, or abuse of other platform users or KINTA staff</li>
          </ul>
          <p>Violations may result in immediate suspension, permanent banning, reporting to law enforcement, and civil or criminal liability.</p>
        </section>

        <!-- 9 -->
        <section id="disputes">
          <h2>9. Dispute Resolution</h2>
          <h3>9.1 Internal Resolution</h3>
          <p>KINTA provides an internal dispute resolution service for transactions. Buyers have <strong>7 days from delivery confirmation</strong> to raise a dispute. Both parties will be notified and given 48 hours to respond before a KINTA mediator makes a determination.</p>
          <h3>9.2 Escalation</h3>
          <p>If internal resolution fails, disputes may be escalated to KINTA's senior resolution team. Decisions of the senior team are final and binding on both parties as a condition of platform use.</p>
          <h3>9.3 Arbitration</h3>
          <p>Any dispute not resolved through internal mediation shall be submitted to arbitration under the rules of the Ghana Arbitration Centre, with proceedings in Accra, Ghana in the English language.</p>
          <h3>9.4 Class Action Waiver</h3>
          <p>You agree that all claims must be brought in your individual capacity, not as a plaintiff or class member in any purported class action or representative proceeding.</p>
        </section>

        <!-- 10 -->
        <section id="ip">
          <h2>10. Intellectual Property</h2>
          <p>The KINTA platform, including its logo, design, software, content, and trademarks, is owned by KINTA Commerce OS and protected by applicable intellectual property laws. You may not reproduce, modify, distribute, or create derivative works from any KINTA content without prior written permission.</p>
          <p>By uploading product images, store branding, or other content to KINTA, you grant KINTA a non-exclusive, worldwide, royalty-free licence to use, display, and distribute such content for the purposes of operating and promoting the platform.</p>
        </section>

        <!-- 11 -->
        <section id="liability">
          <h2>11. Limitation of Liability</h2>
          <p>To the maximum extent permitted by applicable law, KINTA shall not be liable for:</p>
          <ul>
            <li>Loss of profits, revenue, or data arising from use of the platform</li>
            <li>Indirect, incidental, special, or consequential damages</li>
            <li>Actions of third-party sellers, buyers, or riders</li>
            <li>Platform downtime, data loss, or service interruptions</li>
          </ul>
          <p>KINTA's total aggregate liability in any 12-month period shall not exceed the greater of (a) the total fees paid by you to KINTA in that period, or (b) GH₵ 500.</p>
        </section>

        <!-- 12 -->
        <section id="termination">
          <h2>12. Termination</h2>
          <p>KINTA may suspend or terminate your account at any time for violation of these Terms, suspected fraud, illegal activity, or at its sole discretion with or without notice. You may close your account by contacting <strong>support@kinta.africa</strong>. Upon termination, any pending escrow funds will be processed in accordance with the escrow policy before final account closure.</p>
        </section>

        <!-- 13 -->
        <section id="governing-law">
          <h2>13. Governing Law</h2>
          <p>These Terms are governed by and construed in accordance with the laws of the Republic of Ghana, without regard to its conflict-of-law provisions. You consent to the exclusive jurisdiction of the courts of Accra, Ghana for any disputes not subject to arbitration.</p>
        </section>

        <!-- 14 -->
        <section id="contact">
          <h2>14. Contact Us</h2>
          <div class="legal-contact-grid">
            <div class="legal-contact-card">
              <AppIcon name="mail" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">Legal enquiries</div>
                <div class="muted" style="font-size:13.5px">legal@kinta.africa</div>
              </div>
            </div>
            <div class="legal-contact-card">
              <AppIcon name="help" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">General support</div>
                <div class="muted" style="font-size:13.5px">support@kinta.africa</div>
              </div>
            </div>
            <div class="legal-contact-card">
              <AppIcon name="map" :size="20" style="color:var(--accent)" />
              <div>
                <div style="font-weight:700;margin-bottom:4px">Head office</div>
                <div class="muted" style="font-size:13.5px">KINTA Commerce OS, Airport City, Accra, Ghana</div>
              </div>
            </div>
          </div>
        </section>

        <div style="padding:32px 0;border-top:1px solid var(--border);margin-top:24px;color:var(--muted);font-size:13px;line-height:1.7">
          <div style="display:inline-flex;align-items:center;gap:6px;vertical-align:middle"><KintaLogo :size="18" icon-only /></div>
          © 2025 KINTA Commerce OS. These Terms of Service were last updated on 1 January 2025.
          KINTA reserves the right to update these terms at any time with 30 days' notice.
          <RouterLink to="/privacy" style="color:var(--accent);font-weight:600;margin-left:12px">Privacy Policy →</RouterLink>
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
