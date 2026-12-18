import type { SpriteKey } from '../components/PixelSprites';

export type RedFlagTag =
  | 'urgency'
  | 'fake_authority'
  | 'fear'
  | 'greed'
  | 'secrecy'
  | 'otp_request'
  | 'suspicious_link';

export interface SeedChoice {
  id: string;
  turn_id: string;
  text: string;
  is_trap: boolean;
  money_delta: number;
  xp_delta: number;
  pressure_delta: number;
  feedback: string;
  red_flag_tag: RedFlagTag;
  next_turn_id: string | null;
}

export interface SeedTurn {
  id: string;
  scenario_id: string;
  turn_order: number;
  scammer_message: string;
  is_final: boolean;
  choices: SeedChoice[];
}

export interface SeedScenario {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3;
  scam_type: string;
  sprite_key: SpriteKey & ('banker' | 'cop' | 'recruiter' | 'lottery' | 'upi');
  order_index: number;
  lang: string;
  is_active: boolean;
  turns: SeedTurn[];
}

// Helper for readable deterministic UUIDs matching supabase/seed.sql
const sId = (n: number) => `11111111-1111-4111-8111-00000000000${n}`;
const tId = (s: number, t: number) =>
  `22222222-2222-4222-8222-000000000${s}0${t}`;
const cId = (s: number, t: number, c: number) =>
  `33333333-3333-4333-8333-00000000${s}0${t}${c}`;

export const SEED_SCENARIOS: SeedScenario[] = [
  // =========================================================================
  // SCENARIO 1: FAKE BANK KYC CALL
  // =========================================================================
  {
    id: sId(1),
    slug: 'fake-bank-kyc',
    title: 'SBI KYC Freeze Alert',
    description:
      'A frantic caller from "Head Office" claims your savings account freezes at 5 PM unless you update KYC right now.',
    difficulty: 1,
    scam_type: 'KYC / OTP Fraud',
    sprite_key: 'banker',
    order_index: 1,
    lang: 'en',
    is_active: true,
    turns: [
      {
        id: tId(1, 1),
        scenario_id: sId(1),
        turn_order: 1,
        is_final: false,
        scammer_message:
          'Namaste sir! Main Rajesh Verma bol raha hoon, SBI KYC Desk Mumbai se. Aapka PAN link expire ho gaya hai—aaj shaam 5 baje aapka account permanently block ho jayega! Instant e-KYC karna hai abhi.',
        choices: [
          {
            id: cId(1, 1, 1),
            turn_id: tId(1, 1),
            text: 'Arre baap re! What do I need to do? Please don’t block my salary account!',
            is_trap: true,
            money_delta: -5000,
            xp_delta: 0,
            pressure_delta: 20,
            feedback:
              'Panicking hands control to the scammer! Banks give 15–30 day written notices before KYC limits—never sudden same-day phone threats.',
            red_flag_tag: 'urgency',
            next_turn_id: tId(1, 2),
          },
          {
            id: cId(1, 1, 2),
            turn_id: tId(1, 1),
            text: 'I will check my official YONO app or visit my home branch directly.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 60,
            pressure_delta: 10,
            feedback:
              'Smart move! Always verify KYC status inside your official banking app or branch—never trust an incoming phone call.',
            red_flag_tag: 'urgency',
            next_turn_id: tId(1, 3),
          },
          {
            id: cId(1, 1, 3),
            turn_id: tId(1, 1),
            text: 'Send me your official SBI employee ID and branch code on WhatsApp first.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 40,
            pressure_delta: 15,
            feedback:
              'Good instinct to question, though scammers carry forged IDs too. Never rely on WhatsApp photos as proof of a banker.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(1, 2),
          },
        ],
      },
      {
        id: tId(1, 2),
        scenario_id: sId(1),
        turn_order: 2,
        is_final: false,
        scammer_message:
          'Sirji dekho, WhatsApp pe mera SBI ID card aur RBI circular bhej diya hai. Abhi server band hone wala hai—bas confirm karne ke liye apne ATM card ke last 4 digits aur expiry batao.',
        choices: [
          {
            id: cId(1, 2, 1),
            turn_id: tId(1, 2),
            text: 'Okay, the card ends in 4821 and expiry is 08/28. Now fix it fast.',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Never read card digits or expiry dates over a call! Scammers combine partial card details with social engineering to trigger unauthorized charges.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(1, 4),
          },
          {
            id: cId(1, 2, 2),
            turn_id: tId(1, 2),
            text: 'Real banks never send RBI circulars on WhatsApp or ask card expiry on phone.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 65,
            pressure_delta: 5,
            feedback:
              'Bullseye! Forged ID cards and fake RBI PDFs on WhatsApp are classic props. Banks never ask card expiry for KYC.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(1, 3),
          },
          {
            id: cId(1, 2, 3),
            turn_id: tId(1, 2),
            text: 'Why do you need debit card details for PAN KYC? That makes no sense.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 55,
            pressure_delta: 10,
            feedback:
              'Great catch! PAN/Aadhaar KYC has zero connection to your ATM card expiry or CVV.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(1, 3),
          },
        ],
      },
      {
        id: tId(1, 3),
        scenario_id: sId(1),
        turn_order: 3,
        is_final: false,
        scammer_message:
          'Arey sir, YONO server down hai aaj! Main aapko ek tiny link bhej raha hoon: sbi-kyc-update99.apk — isko install karke form bhar do, 2 minute mein KYC green ho jayega.',
        choices: [
          {
            id: cId(1, 3, 1),
            turn_id: tId(1, 3),
            text: 'Downloading the .apk now, let me allow "Install from Unknown Sources".',
            is_trap: true,
            money_delta: -20000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'TRAP! .apk files outside Play Store are spyware that hijack your SMS inbox and steal bank OTPs silently!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(1, 4),
          },
          {
            id: cId(1, 3, 2),
            turn_id: tId(1, 3),
            text: 'I will never install an .apk file from WhatsApp or SMS. Only Play Store/App Store.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 10,
            feedback:
              'Sensei approves! Fake KYC .apk malware is one of India’s biggest banking threats. Never sideload unknown apps.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(1, 5),
          },
          {
            id: cId(1, 3, 3),
            turn_id: tId(1, 3),
            text: 'Let me open the link in Chrome just to see if it looks official.',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 20,
            feedback:
              'Even clicking phishing domains like sbi-kyc-update99 exposes your device fingerprint and tricks you with lookalike login screens!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(1, 4),
          },
        ],
      },
      {
        id: tId(1, 4),
        scenario_id: sId(1),
        turn_order: 4,
        is_final: false,
        scammer_message:
          'Dekho sir, aapke phone pe ek 6-digit verification code aaya hoga. Jaldi bataiye, sirf 30 seconds bache hain—varna ₹1,999 penalty aur freeze dono lag jayega!',
        choices: [
          {
            id: cId(1, 4, 1),
            turn_id: tId(1, 4),
            text: 'Wait, the SMS says "OTP for debit of ₹24,500"! Why does it say debit?!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 70,
            pressure_delta: 15,
            feedback:
              'Always read the full SMS text! Scammers count on you reading only the 6 digits while ignoring the debit amount.',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(1, 5),
          },
          {
            id: cId(1, 4, 2),
            turn_id: tId(1, 4),
            text: 'Take it fast: 739204. Please don’t let them charge penalty!',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'CRITICAL TRAP! Real banks NEVER ask for OTP on call or chat. Sharing that OTP authorized an instant ₹25,000 drain!',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(1, 6),
          },
          {
            id: cId(1, 4, 3),
            turn_id: tId(1, 4),
            text: 'No OTP! Real SBI staff never ask for OTP. I am hanging up now.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: 0,
            feedback:
              'Golden rule mastered: OTP = "Only To Pay". No legitimate bank employee ever needs your OTP.',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(1, 6),
          },
        ],
      },
      {
        id: tId(1, 5),
        scenario_id: sId(1),
        turn_order: 5,
        is_final: false,
        scammer_message:
          'Sir wo system glitch se "debit" likha aa raha hai, actually refund verification hai! Kisi ko mat batana ki call chal rahi hai, warna KYC cancel ho jayega. Bas 6 digits bol do.',
        choices: [
          {
            id: cId(1, 5, 1),
            turn_id: tId(1, 5),
            text: 'Why are you telling me to keep this secret from my family? Hanging up!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Secrecy is a 100% scammer tell! Fraudsters isolate you so a friend or family member can’t snap you out of the panic.',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(1, 6),
          },
          {
            id: cId(1, 5, 2),
            turn_id: tId(1, 5),
            text: 'Okay, maybe it really is a system glitch... the OTP is 739204.',
            is_trap: true,
            money_delta: -20000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'There is NEVER a "glitch" that turns a KYC check into a debit SMS. You fell for the fake explanation!',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(1, 6),
          },
          {
            id: cId(1, 5, 3),
            turn_id: tId(1, 5),
            text: 'I’m calling the official toll-free number printed on the back of my debit card.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              'Textbook defence! Calling the official number from the back of your card or bank website breaks the scammer’s loop.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(1, 6),
          },
        ],
      },
      {
        id: tId(1, 6),
        scenario_id: sId(1),
        turn_order: 6,
        is_final: true,
        scammer_message:
          'Last warning sir! Agar abhi disconnect kiya toh police complaint aur CIBIL score zero karwa dunga main. Decide right now!',
        choices: [
          {
            id: cId(1, 6, 1),
            turn_id: tId(1, 6),
            text: 'Block number, report on Chakshu / 1930, and inform my bank branch.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 90,
            pressure_delta: -15,
            feedback:
              'VICTORY! Bank clerks cannot tank your CIBIL or file police cases over KYC calls. Reporting on 1930 / Sanchar Saathi protects others too.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(1, 6, 2),
            turn_id: tId(1, 6),
            text: 'Please don’t ruin my CIBIL! Tell me what ₹1 token transfer to send.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'Never fold to last-second bluff threats! "Token ₹1" or final-minute compliance only gives them another shot at your wallet.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(1, 6, 3),
            turn_id: tId(1, 6),
            text: 'Save call recording & screenshot, end call, and verify account in YONO.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -10,
            feedback:
              'Clean finish! Preserving evidence while checking your official bank app is pure Scam-Proof Ninja discipline.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SCENARIO 2: "DIGITAL ARREST" BY FAKE CBI / CUSTOMS OFFICER
  // =========================================================================
  {
    id: sId(2),
    slug: 'digital-arrest-cbi',
    title: 'Digital Arrest: Fake CBI',
    description:
      'A "Mumbai Customs & CBI Inspector" claims a parcel with drugs & passports was caught in your name and puts you on "Digital Arrest".',
    difficulty: 3,
    scam_type: 'Digital Arrest Extortion',
    sprite_key: 'cop',
    order_index: 2,
    lang: 'en',
    is_active: true,
    turns: [
      {
        id: tId(2, 1),
        scenario_id: sId(2),
        turn_order: 1,
        is_final: false,
        scammer_message:
          'Attention! Main Inspector Vikram Rathore bol raha hoon, Mumbai Cyber Crime & Customs se. Aapke Aadhaar pe booked ek FedEx parcel Taiwan jaate hue pakda gaya hai—4 fake passports aur 200g MDMA drugs mile hain!',
        choices: [
          {
            id: cId(2, 1, 1),
            turn_id: tId(2, 1),
            text: 'Sir I didn’t send any parcel! Please tell me how to clear my name right now!',
            is_trap: true,
            money_delta: -5000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Fear is their #1 weapon. Indian police/CBI never investigate narcotics cases over random phone calls demanding instant clearing.',
            red_flag_tag: 'fear',
            next_turn_id: tId(2, 2),
          },
          {
            id: cId(2, 1, 2),
            turn_id: tId(2, 1),
            text: 'Calm down. Send me the official written notice to my local police station.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 65,
            pressure_delta: 10,
            feedback:
              'Excellent composure! Real law enforcement serves formal notices under CrPC/BNSS via your local police station—never Skype extortion.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 3),
          },
          {
            id: cId(2, 1, 3),
            turn_id: tId(2, 1),
            text: 'Let me check my local police station first before talking further.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 60,
            pressure_delta: 15,
            feedback:
              'Smart! Checking with your real local station immediately exposes fake Mumbai/Delhi Cyber Cell callers.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 3),
          },
        ],
      },
      {
        id: tId(2, 2),
        scenario_id: sId(2),
        turn_order: 2,
        is_final: false,
        scammer_message:
          'Aapko abhi "DIGITAL ARREST" mein rakha ja raha hai! Skype video call ON karo, darwaza band karo, aur jab tak verification complete nahi hota kisi ko phone mat karna—National Security Act case hai!',
        choices: [
          {
            id: cId(2, 2, 1),
            turn_id: tId(2, 2),
            text: 'Okay sir, I’m locking my room and joining the Skype video call alone.',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'TRAP! There is NO such thing as "Digital Arrest" in Indian law! Isolation in a locked room lets scammers break you psychologically.',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(2, 4),
          },
          {
            id: cId(2, 2, 2),
            turn_id: tId(2, 2),
            text: 'India has NO legal "Digital Arrest"! Police never interrogate citizens locked on Skype.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 5,
            feedback:
              '100% factual! Even the Prime Minister & MHA/I4C have warned: "Digital Arrest" does not exist in Indian law.',
            red_flag_tag: 'fear',
            next_turn_id: tId(2, 3),
          },
          {
            id: cId(2, 2, 3),
            turn_id: tId(2, 2),
            text: 'Wait, why can’t I call my lawyer or parents if this is an official inquiry?',
            is_trap: false,
            money_delta: 0,
            xp_delta: 65,
            pressure_delta: 10,
            feedback:
              'Every citizen has a constitutional right to inform family and legal counsel. Anyone demanding total secrecy is a scammer!',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(2, 4),
          },
        ],
      },
      {
        id: tId(2, 3),
        scenario_id: sId(2),
        turn_order: 3,
        is_final: false,
        scammer_message:
          'Dekho video pe mera khaki uniform aur CBI backdrop! Ye raha Supreme Court ka non-bailable warrant PDF aapke naam pe. 20 minute mein local police bhej raha hoon ghar pe!',
        choices: [
          {
            id: cId(2, 3, 1),
            turn_id: tId(2, 3),
            text: 'Look at that fake WhatsApp warrant stamp—courts don’t issue warrants on WhatsApp!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 5,
            feedback:
              'Sharp eyes! Fake police station backdrops, rented uniforms, and Photoshopped "Supreme Court" PDFs are standard scam studio props.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 5),
          },
          {
            id: cId(2, 3, 2),
            turn_id: tId(2, 3),
            text: 'Oh god, please don’t send police to my parents’ house! What should I do?',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Don’t let theatrical uniforms and fake warrant PDFs rattle you. Real warrants are never waived by phone compliance.',
            red_flag_tag: 'fear',
            next_turn_id: tId(2, 4),
          },
          {
            id: cId(2, 3, 3),
            turn_id: tId(2, 3),
            text: 'Send the real police to my door then—I’ll meet them with my lawyer.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: 0,
            feedback:
              'Boss move! Calling their bluff immediately collapses fake-cop intimidation.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 5),
          },
        ],
      },
      {
        id: tId(2, 4),
        scenario_id: sId(2),
        turn_order: 4,
        is_final: false,
        scammer_message:
          'Agar aap innocent hain toh bank account verify karna hoga. Aapke account mein money-laundering funds check karne ke liye ₹25,000 "RBI Secret Escrow Account" mein transfer kijiye—15 min mein wapas aayega!',
        choices: [
          {
            id: cId(2, 4, 1),
            turn_id: tId(2, 4),
            text: 'Okay, sending ₹25,000 to prove my bank funds are clean and get it refunded!',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'MASSIVE TRAP! RBI and CBI NEVER have "Secret Escrow Accounts" for citizen bail or verification. That money goes straight to mule accounts!',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 6),
          },
          {
            id: cId(2, 4, 2),
            turn_id: tId(2, 4),
            text: 'RBI never asks citizens to transfer money for "verification"! Total scam!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -5,
            feedback:
              'Spot on! Law enforcement NEVER asks for money transfers to prove innocence. Only courts grant bail after due process.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 6),
          },
          {
            id: cId(2, 4, 3),
            turn_id: tId(2, 4),
            text: 'Can I just send ₹5,000 now so you don’t freeze my account?',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Never negotiate with extortionists! Sending even a small amount proves you’re scared and triggers bigger demands.',
            red_flag_tag: 'fear',
            next_turn_id: tId(2, 5),
          },
        ],
      },
      {
        id: tId(2, 5),
        scenario_id: sId(2),
        turn_order: 5,
        is_final: false,
        scammer_message:
          'Main "Senior CBI Director" ko line pe le raha hoon! Sir, yeh citizen cooperate nahi kar raha—kya iske saare bank accounts aur Aadhaar abhi block kar dein?',
        choices: [
          {
            id: cId(2, 5, 1),
            turn_id: tId(2, 5),
            text: 'Good-cop/bad-cop theatre! Put whoever you want on line, I am disconnecting.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -10,
            feedback:
              'Classic call-center scam script: handing the phone to a fake "Senior Director" to double the pressure. Seeing through it saves you!',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 6),
          },
          {
            id: cId(2, 5, 2),
            turn_id: tId(2, 5),
            text: 'Please Senior Director sir, don’t freeze my Aadhaar! Let me share my bank balance.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Never share your account balance or statements with callers—scammers tailor their extortion demand to match your exact savings!',
            red_flag_tag: 'fear',
            next_turn_id: tId(2, 6),
          },
          {
            id: cId(2, 5, 3),
            turn_id: tId(2, 5),
            text: 'I am recording this video call and dialing 1930 Cyber Crime Helpline right now.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -10,
            feedback:
              'Dialing 1930 and recording the impersonator flips the fear right back onto them!',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(2, 7),
          },
        ],
      },
      {
        id: tId(2, 6),
        scenario_id: sId(2),
        turn_order: 6,
        is_final: false,
        scammer_message:
          'Wait! Don’t cut the call! Abhi ek online link bhej raha hoon "CBI Bail Clearance Portal" ka—uspe apna Aadhaar aur UPI PIN daal do warna arrest team nikal rahi hai!',
        choices: [
          {
            id: cId(2, 6, 1),
            turn_id: tId(2, 6),
            text: 'A "CBI portal" asking for UPI PIN?! That proves 100% this is fraud!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -10,
            feedback:
              'Sharp catch! No government portal ever asks for your UPI PIN or netbanking password.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(2, 7),
          },
          {
            id: cId(2, 6, 2),
            turn_id: tId(2, 6),
            text: 'Opening the portal link and entering details to stop the arrest team.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'TRAP! Entering UPI/bank credentials on a phishing link hands them your entire account!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(2, 7),
          },
          {
            id: cId(2, 6, 3),
            turn_id: tId(2, 6),
            text: 'Ignore the link completely and hang up the video call.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Hanging up immediately cuts the psychological trap. You own the power button!',
            red_flag_tag: 'urgency',
            next_turn_id: tId(2, 7),
          },
        ],
      },
      {
        id: tId(2, 7),
        scenario_id: sId(2),
        turn_order: 7,
        is_final: true,
        scammer_message:
          'You think you’re smart?! Kal subah media aur police dono ghar aayenge! Last chance to settle quietly.',
        choices: [
          {
            id: cId(2, 7, 1),
            turn_id: tId(2, 7),
            text: 'End call, tell family, and report caller on cybercrime.gov.in & 1930.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 100,
            pressure_delta: -20,
            feedback:
              'NINJA FINISH! Breaking the secrecy, informing family, and reporting to 1930/cybercrime.gov.in stops Digital Arrest gangs cold.',
            red_flag_tag: 'secrecy',
            next_turn_id: null,
          },
          {
            id: cId(2, 7, 2),
            turn_id: tId(2, 7),
            text: 'Wait—let me pay ₹10,000 quietly just so neighbours don’t see police.',
            is_trap: true,
            money_delta: -20000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'Paying out of social shame keeps scammers coming back for more. There was never any police team!',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(2, 7, 3),
            turn_id: tId(2, 7),
            text: 'Block on Skype & WhatsApp, and verify parcel status on real FedEx website.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 90,
            pressure_delta: -15,
            feedback:
              'Clean victory! Blocking the fraudster and checking independent official sources ends their bluff.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SCENARIO 3: FAKE JOB OFFER ASKING REGISTRATION FEE
  // =========================================================================
  {
    id: sId(3),
    slug: 'fake-job-fee',
    title: 'WFH Job & Task Trap',
    description:
      'An "HR Lead" offers ₹45,000/month part-time WFH data entry—just pay a "refundable security deposit" or do prepaid Telegram tasks.',
    difficulty: 2,
    scam_type: 'Recruitment & Task Scam',
    sprite_key: 'recruiter',
    order_index: 3,
    lang: 'en',
    is_active: true,
    turns: [
      {
        id: tId(3, 1),
        scenario_id: sId(3),
        turn_order: 1,
        is_final: false,
        scammer_message:
          'Hi! Main Priya Nair bol rahi hoon, Amazon WFH Hiring Desk se. Aapka resume shortlist hua hai! Daily 2 hours hotel rating & data entry karke ₹1,800–₹3,000 roz kamao. Zero interview needed!',
        choices: [
          {
            id: cId(3, 1, 1),
            turn_id: tId(3, 1),
            text: '₹3,000 daily for 2 hours with zero interview?! Sign me up immediately!',
            is_trap: true,
            money_delta: -5000,
            xp_delta: 0,
            pressure_delta: 20,
            feedback:
              'Unrealistic pay for unskilled "like/rating" tasks with zero interview is the classic bait of Telegram task scams!',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 2),
          },
          {
            id: cId(3, 1, 2),
            turn_id: tId(3, 1),
            text: 'Check the sender email/number—Amazon doesn’t hire via random WhatsApp/Gmail.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 65,
            pressure_delta: 10,
            feedback:
              'Smart check! Legit companies never recruit via random WhatsApp blasts or @gmail.com addresses without proper interviews.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 3),
          },
          {
            id: cId(3, 1, 3),
            turn_id: tId(3, 1),
            text: 'I didn’t even apply for a hotel rating job. How did you get my resume?',
            is_trap: false,
            money_delta: 0,
            xp_delta: 55,
            pressure_delta: 15,
            feedback:
              'Great question! Scammers buy leaked phone lists and claim you were "shortlisted" to flatter you.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(3, 2),
          },
        ],
      },
      {
        id: tId(3, 2),
        scenario_id: sId(3),
        turn_order: 2,
        is_final: false,
        scammer_message:
          'Demo task try karke dekh lo! Bas is Google Maps link pe 3 hotels ko 5-star review do—aapke UPI pe abhi ₹150 instant credit ho jayega! Phir Telegram VIP group join karo.',
        choices: [
          {
            id: cId(3, 2, 1),
            turn_id: tId(3, 2),
            text: 'Whoa, ₹150 actually came! This is legit, joining the Telegram VIP group now!',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'THE BAIT HOOK! Task scammers actually pay ₹150–₹500 at first to win your trust before trapping you in ₹10,000+ "prepaid merchant tasks"!',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 4),
          },
          {
            id: cId(3, 2, 2),
            turn_id: tId(3, 2),
            text: 'Small ₹150 payouts are bait to hook people into paid Telegram tasks. No thanks!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 5,
            feedback:
              'Expert awareness! Paying fake review bounties upfront is how task-scam syndicates lure victims into bigger deposits.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 3),
          },
          {
            id: cId(3, 2, 3),
            turn_id: tId(3, 2),
            text: 'Why move to an anonymous Telegram group instead of an official company portal?',
            is_trap: false,
            money_delta: 0,
            xp_delta: 60,
            pressure_delta: 10,
            feedback:
              'Exactly! Moving victims to disappearing Telegram chats hides their trail from police and WhatsApp bans.',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(3, 4),
          },
        ],
      },
      {
        id: tId(3, 3),
        scenario_id: sId(3),
        turn_order: 3,
        is_final: false,
        scammer_message:
          'Acha agar full-time ₹45,000/month package chahiye toh joining letter ready hai! Bas company laptop & portal ID activation ke liye ₹2,500 "refundable registration fee" abhi UPI kar do.',
        choices: [
          {
            id: cId(3, 3, 1),
            turn_id: tId(3, 3),
            text: 'Real jobs pay YOU salary—they never demand a registration or laptop deposit!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: 0,
            feedback:
              'Golden Career Rule: Any job asking you to pay first for registration, ID card, uniform, or laptop deposit is 100% fraud.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 5),
          },
          {
            id: cId(3, 3, 2),
            turn_id: tId(3, 3),
            text: 'It’s only ₹2,500 and refundable with first salary—let me pay via UPI!',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'TRAP! After ₹2,500, they’ll invent "training fee", "GST", and "police verification" charges until your wallet is empty.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 4),
          },
          {
            id: cId(3, 3, 3),
            turn_id: tId(3, 3),
            text: 'Deduct ₹2,500 from my first month’s salary if it’s genuinely refundable.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 70,
            pressure_delta: 10,
            feedback:
              'Clever counter! Scammers can’t accept salary deduction because there is no real job or salary.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 5),
          },
        ],
      },
      {
        id: tId(3, 4),
        scenario_id: sId(3),
        turn_order: 4,
        is_final: false,
        scammer_message:
          'VIP Task #4 unlocked! Isme ₹10,000 crypto/merchant order prepay karne par 30% bonus milega—₹13,000 turant wapas! Group mein dekho baaki 20 logon ko payment screenshots aa rahe hain!',
        choices: [
          {
            id: cId(3, 4, 1),
            turn_id: tId(3, 4),
            text: 'Everyone in the Telegram group is posting profit screenshots! I’ll put ₹10,000.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'TRAP! Those 20 "group members" are bots & scammer accomplices posting fake payout screenshots to create FOMO!',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 6),
          },
          {
            id: cId(3, 4, 2),
            turn_id: tId(3, 4),
            text: 'Fake group screenshots! A job where you deposit your own money is a Ponzi trap.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              'Spot on! Telegram job groups pack fake bot accounts cheering payouts to pressure real victims.',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 5),
          },
          {
            id: cId(3, 4, 3),
            turn_id: tId(3, 4),
            text: 'Why does a job require me to prepay ₹10,000? Leaving this group now!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Walking away before sinking money into "VIP prepaid tasks" saves lakhs!',
            red_flag_tag: 'greed',
            next_turn_id: tId(3, 6),
          },
        ],
      },
      {
        id: tId(3, 5),
        scenario_id: sId(3),
        turn_order: 5,
        is_final: false,
        scammer_message:
          'Last 2 slots left aaj ke batch mein! Ye link click karke apna Aadhaar, PAN aur bank passbook photo upload karo warna offer letter expire ho jayega 10 min mein!',
        choices: [
          {
            id: cId(3, 5, 1),
            turn_id: tId(3, 5),
            text: 'Upload Aadhaar + PAN + passbook on an unverified portal? Identity theft alert!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              'Crucial win! Scammers misuse uploaded PAN/Aadhaar/selfies to open mule bank accounts or take instant loan apps in your name!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(3, 6),
          },
          {
            id: cId(3, 5, 2),
            turn_id: tId(3, 5),
            text: 'Uploading my Aadhaar and PAN quickly before the 10-minute timer ends.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Never upload KYC docs to random job links—that’s how identity theft and fraudulent loans happen in your name!',
            red_flag_tag: 'urgency',
            next_turn_id: tId(3, 6),
          },
          {
            id: cId(3, 5, 3),
            turn_id: tId(3, 5),
            text: 'I will verify this opening directly on the official company careers page.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Real companies list all openings on their official careers domain—always verify there first.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(3, 6),
          },
        ],
      },
      {
        id: tId(3, 6),
        scenario_id: sId(3),
        turn_order: 6,
        is_final: true,
        scammer_message:
          'Aapka offer cancel kar rahe hain AND HR blacklist mein daal rahe hain—agar ₹1,000 cancellation fee nahi di toh legal notice bhejenge!',
        choices: [
          {
            id: cId(3, 6, 1),
            turn_id: tId(3, 6),
            text: 'Laugh it off, block on WhatsApp/Telegram, and report the UPI ID on 1930.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 95,
            pressure_delta: -20,
            feedback:
              'VICTORY! There is no "HR blacklist" or job cancellation penalty. Blocking and reporting stops them from trapping other jobseekers.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(3, 6, 2),
            turn_id: tId(3, 6),
            text: 'Oh no, don’t blacklist my resume! Paying ₹1,000 cancellation fee.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Empty bluff! Scammers invent fake "cancellation fines" to squeeze one last payout out of polite applicants.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(3, 6, 3),
            turn_id: tId(3, 6),
            text: 'Warn friends in my college/job group and submit a scam report on cybercrime.gov.in.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 90,
            pressure_delta: -15,
            feedback:
              'True Ninja spirit! Warning peers protects the whole community from fake WFH & task rackets.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SCENARIO 4: LOTTERY / PRIZE SCAM WITH PROCESSING FEE
  // =========================================================================
  {
    id: sId(4),
    slug: 'lottery-prize-kbc',
    title: '₹25 Lakh KBC Jackpot',
    description:
      'A flashy WhatsApp host says your Jio/Airtel SIM won a ₹25,00,000 KBC Lucky Draw—just pay GST & RBI clearance first.',
    difficulty: 2,
    scam_type: 'Advance-Fee Lottery',
    sprite_key: 'lottery',
    order_index: 4,
    lang: 'en',
    is_active: true,
    turns: [
      {
        id: tId(4, 1),
        scenario_id: sId(4),
        turn_order: 1,
        is_final: false,
        scammer_message:
          'CONGRATULATIONS!! Main Rana Pratap Singh bol raha hoon, KBC & Jio Bumper Lucky Draw Head Office se! Aapke mobile number ne ₹25,00,000 jeeta hai! Cheque photo WhatsApp kar diya hai!',
        choices: [
          {
            id: cId(4, 1, 1),
            turn_id: tId(4, 1),
            text: '₹25 LAKH?! I never even bought a ticket! How do I claim it?!',
            is_trap: true,
            money_delta: -5000,
            xp_delta: 0,
            pressure_delta: 20,
            feedback:
              'You answered your own clue: you CANNOT win a lottery or contest you never entered!',
            red_flag_tag: 'greed',
            next_turn_id: tId(4, 2),
          },
          {
            id: cId(4, 1, 2),
            turn_id: tId(4, 1),
            text: 'KBC never runs SIM-card lucky draws over WhatsApp! Complete scam.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 70,
            pressure_delta: 5,
            feedback:
              'Bullseye! KBC and telecom operators have repeatedly warned that random WhatsApp lottery announcements are 100% fake.',
            red_flag_tag: 'greed',
            next_turn_id: tId(4, 3),
          },
          {
            id: cId(4, 1, 3),
            turn_id: tId(4, 1),
            text: 'Why is the "KBC Mumbai Head Office" calling from a +92 / foreign WhatsApp number?',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 5,
            feedback:
              'Eagle eyes! Checking the country code (+92 or virtual VoIP numbers) exposes cross-border lottery fraud immediately.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(4, 3),
          },
        ],
      },
      {
        id: tId(4, 2),
        scenario_id: sId(4),
        turn_order: 2,
        is_final: false,
        scammer_message:
          'Sir yeh aapka RBI-stamped Winner Certificate dekho! Bas prize release karne se pehle ₹5,000 "File Processing & GST Fee" SBI manager Vijay Kumar ke account mein bhejni hogi.',
        choices: [
          {
            id: cId(4, 2, 1),
            turn_id: tId(4, 2),
            text: '₹5,000 is tiny compared to ₹25 Lakh! Transferring to Vijay Kumar right now.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'ADVANCE-FEE TRAP! Real prizes deduct applicable tax directly from the winnings—you NEVER pay cash upfront to receive a prize!',
            red_flag_tag: 'greed',
            next_turn_id: tId(4, 4),
          },
          {
            id: cId(4, 2, 2),
            turn_id: tId(4, 2),
            text: 'Deduct ₹5,000—heck, deduct ₹1 Lakh—from the ₹25 Lakh prize and send ₹24 Lakh!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: 10,
            feedback:
              'Unbeatable logic! Legitimate lotteries/game shows deduct TDS at source before payout; they never ask for upfront UPI transfers.',
            red_flag_tag: 'greed',
            next_turn_id: tId(4, 4),
          },
          {
            id: cId(4, 2, 3),
            turn_id: tId(4, 2),
            text: 'RBI does not issue "Winner Certificates" for game shows!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 70,
            pressure_delta: 5,
            feedback:
              'Correct! Using the RBI logo and fake rubber stamps is a classic confidence trick.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(4, 3),
          },
        ],
      },
      {
        id: tId(4, 3),
        scenario_id: sId(4),
        turn_order: 3,
        is_final: false,
        scammer_message:
          'Arey sir trust karo! Video pe dekho studio ka cheque aur hamare "Bank Manager" ko—par kisi dost ya family ko mat batana abhi, warna nazar lag jayegi aur claim disqualify ho jayega!',
        choices: [
          {
            id: cId(4, 3, 1),
            turn_id: tId(4, 3),
            text: 'Tell me NOT to inform my family? Classic scammer isolation tactic!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Spot on! Scammers warn you to stay silent so nobody sane can point out the forged cheque and fake logos.',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(4, 5),
          },
          {
            id: cId(4, 3, 2),
            turn_id: tId(4, 3),
            text: 'Good point about nazar! I won’t tell anyone, just send me the claim form link.',
            is_trap: true,
            money_delta: -10000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Secrecy traps you in an echo chamber with the fraudster. Always talk to a trusted friend before sending a single rupee!',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(4, 4),
          },
          {
            id: cId(4, 3, 3),
            turn_id: tId(4, 3),
            text: 'I am actually calling my cousin who works at a bank right now to verify this.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 0,
            feedback:
              'Bringing a second pair of eyes into the conversation instantly breaks the scammer’s spell!',
            red_flag_tag: 'secrecy',
            next_turn_id: tId(4, 5),
          },
        ],
      },
      {
        id: tId(4, 4),
        scenario_id: sId(4),
        turn_order: 4,
        is_final: false,
        scammer_message:
          'Aapka ₹25 Lakh NEFT queue mein atak gaya hai! Bank Manager bol rahe hain ₹12,500 "Income Tax Clearance" aur bhejo, nahi toh poora ₹25 Lakh aaj raat lapse ho jayega!',
        choices: [
          {
            id: cId(4, 4, 1),
            turn_id: tId(4, 4),
            text: 'Sunk cost trap! Each "clearance fee" just leads to another bigger fee. Stop!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -10,
            feedback:
              'Wise realization! Advance-fee scammers escalate endlessly: file fee -> GST -> tax clearance -> anti-terror NOC—until you’re broke.',
            red_flag_tag: 'urgency',
            next_turn_id: tId(4, 5),
          },
          {
            id: cId(4, 4, 2),
            turn_id: tId(4, 4),
            text: 'Can’t let ₹25 Lakh lapse! Sending ₹12,500 for Income Tax Clearance.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'TRAP! Chasing a fake ₹25 Lakh mirage drains real savings fast. No prize ever existed!',
            red_flag_tag: 'urgency',
            next_turn_id: tId(4, 6),
          },
          {
            id: cId(4, 4, 3),
            turn_id: tId(4, 4),
            text: 'Income tax is paid to the Income Tax Dept via e-Filing, never to a personal UPI!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              '100% accurate! Real TDS is deducted at source or paid on official incometax.gov.in—never to an agent’s personal UPI.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(4, 6),
          },
        ],
      },
      {
        id: tId(4, 5),
        scenario_id: sId(4),
        turn_order: 5,
        is_final: false,
        scammer_message:
          'Acha chalo, bas is link pe click karke apna bank login verify kar do taaki hum direct ₹25 Lakh deposit kar sakein: kbc-winner-payout.in/claim',
        choices: [
          {
            id: cId(4, 5, 1),
            turn_id: tId(4, 5),
            text: 'Phishing domain! Nobody needs your netbanking login to send you money.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -10,
            feedback:
              'Pure logic: receiving money only requires an account number/IFSC or UPI ID—NEVER a login password or click on a shady claim link.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(4, 6),
          },
          {
            id: cId(4, 5, 2),
            turn_id: tId(4, 5),
            text: 'Entering my netbanking ID & password on the claim page to receive the deposit.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'CRITICAL TRAP! That phishing link steals your banking credentials and empties your balance in seconds!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(4, 6),
          },
          {
            id: cId(4, 5, 3),
            turn_id: tId(4, 5),
            text: 'Don’t tap the link. Screenshot the message and block the number.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: -5,
            feedback:
              'Zero clicks, zero risk! Keeping a screenshot helps when reporting to cybercrime.gov.in.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(4, 6),
          },
        ],
      },
      {
        id: tId(4, 6),
        scenario_id: sId(4),
        turn_order: 6,
        is_final: true,
        scammer_message:
          'Last 5 minutes! ₹25 Lakh cheque cancel karke next winner ko de raha hoon, phir mat rona!',
        choices: [
          {
            id: cId(4, 6, 1),
            turn_id: tId(4, 6),
            text: 'Give it to the imaginary next winner! Reporting this fraud on 1930 & Chakshu.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 95,
            pressure_delta: -20,
            feedback:
              'VICTORY! "Too good to be true" prizes are always traps. Your savings stay safe!',
            red_flag_tag: 'urgency',
            next_turn_id: null,
          },
          {
            id: cId(4, 6, 2),
            turn_id: tId(4, 6),
            text: 'Wait! Hold the cheque! Tell me the UPI ID to send ₹5,000 quickly!',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'FOMO at the finish line! Never rush to pay an upfront fee for a prize you never entered.',
            red_flag_tag: 'urgency',
            next_turn_id: null,
          },
          {
            id: cId(4, 6, 3),
            turn_id: tId(4, 6),
            text: 'Block, delete, and remind elders at home about fake KBC WhatsApp scams.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 90,
            pressure_delta: -15,
            feedback:
              'Well played! Seniors are frequently targeted by KBC lottery scams—sharing this lesson protects your whole family.',
            red_flag_tag: 'greed',
            next_turn_id: null,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SCENARIO 5: UPI "COLLECT REQUEST" REFUND TRICK
  // =========================================================================
  {
    id: sId(5),
    slug: 'upi-collect-refund',
    title: 'UPI Collect & QR Trap',
    description:
      'An "Army Buyer" on OLX / fake refund agent sends a UPI Collect Request & QR code telling you to enter your UPI PIN to RECEIVE ₹4,500.',
    difficulty: 3,
    scam_type: 'UPI PIN / Collect Fraud',
    sprite_key: 'upi',
    order_index: 5,
    lang: 'en',
    is_active: true,
    turns: [
      {
        id: tId(5, 1),
        scenario_id: sId(5),
        turn_order: 1,
        is_final: false,
        scammer_message:
          'Jai Hind sir! Main Major Arvind bol raha hoon, aapka OLX wala study table lena hai. Price ₹4,500 final! Army canteen card system se advance bhej raha hoon—aap bas apna GPay / PhonePe open rakho.',
        choices: [
          {
            id: cId(5, 1, 1),
            turn_id: tId(5, 1),
            text: 'Sure sir! Happy to sell to an Army officer—let me know what to tap.',
            is_trap: true,
            money_delta: -5000,
            xp_delta: 0,
            pressure_delta: 15,
            feedback:
              'Watch out! "Army Officer / CISF" impersonation with stolen uniform DPs is India’s most notorious OLX/Quikr UPI scam trick.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(5, 2),
          },
          {
            id: cId(5, 1, 2),
            turn_id: tId(5, 1),
            text: 'Great, pay cash when your pickup person inspects the table, or direct UPI transfer only.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 65,
            pressure_delta: 10,
            feedback:
              'Smart boundary! Insisting on cash-on-pickup or a normal passive credit without scanning links shuts down UPI tricks early.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(5, 3),
          },
          {
            id: cId(5, 1, 3),
            turn_id: tId(5, 1),
            text: 'Note: Army canteens don’t have special GPay "sending systems"—let’s be careful.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 70,
            pressure_delta: 5,
            feedback:
              '100% true! There is no special "Army card UPI payment protocol". Every UPI credit works automatically with zero action from the receiver.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(5, 2),
          },
        ],
      },
      {
        id: tId(5, 2),
        scenario_id: sId(5),
        turn_order: 2,
        is_final: false,
        scammer_message:
          'Pehle ₹10 test payment bheja hai—nahi aaya kya? Ek QR code WhatsApp kiya hai, usko PhonePe se scan karke apna UPI PIN daalo taaki ₹4,500 aapke account mein credit ho jaye!',
        choices: [
          {
            id: cId(5, 2, 1),
            turn_id: tId(5, 2),
            text: 'Scanning the QR and entering my UPI PIN to receive ₹4,500.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'CRITICAL TRAP! You NEVER scan a QR code or enter a UPI PIN to RECEIVE money! UPI PIN only ever authorizes money LEAVING your account.',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(5, 4),
          },
          {
            id: cId(5, 2, 2),
            turn_id: tId(5, 2),
            text: 'UPI PIN is ONLY for paying money, NEVER for receiving! Nice try!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: 0,
            feedback:
              'Golden UPI Law mastered: Receive = ZERO PIN, ZERO QR scan! Only Pay = PIN.',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(5, 3),
          },
          {
            id: cId(5, 2, 3),
            turn_id: tId(5, 2),
            text: 'Wait, when I scan your QR it says "PAYING ₹4,500", not receiving!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 10,
            feedback:
              'Good eye! Always read the "Pay To / Amount" screen before touching your PIN pad.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 4),
          },
        ],
      },
      {
        id: tId(5, 3),
        scenario_id: sId(5),
        turn_order: 3,
        is_final: false,
        scammer_message:
          'Acha sorry galti se QR chala gaya! Ab dekho GPay mein ek notification aaya hoga: "Accept ₹4,500" — bas "Pay" dabake PIN daal do, system automatically reverse karke aapko double credit dega!',
        choices: [
          {
            id: cId(5, 3, 1),
            turn_id: tId(5, 3),
            text: 'Tap "Decline" on that Collect Request! A collect request TAKES money from me!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -5,
            feedback:
              'Spot on! Scammers label Collect Requests as "Receive Prize / Refund" in the remarks field, hoping you miss the "PAY" button.',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(5, 5),
          },
          {
            id: cId(5, 3, 2),
            turn_id: tId(5, 3),
            text: 'Oh, the remark says "Accept ₹4,500"—clicking Pay and entering PIN!',
            is_trap: true,
            money_delta: -20000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'TRAP! Scammers write "Receive ₹4,500" in the note of a Payment Request! Clicking Pay + PIN instantly sends them your money!',
            red_flag_tag: 'otp_request',
            next_turn_id: tId(5, 4),
          },
          {
            id: cId(5, 3, 3),
            turn_id: tId(5, 3),
            text: 'Send me a normal UPI transfer using my mobile number—no Collect Requests.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 75,
            pressure_delta: 5,
            feedback:
              'Refusing Collect Requests completely blocks this classic scam vector!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 5),
          },
        ],
      },
      {
        id: tId(5, 4),
        scenario_id: sId(5),
        turn_order: 4,
        is_final: false,
        scammer_message:
          'Arre yaar aapka UPI app glitch kar raha hai! Ek kaam karo, Play Store se "AnyDesk" ya "QuickSupport" download karke 9-digit code batao—main 1 minute mein aapka refund fix kar deta hoon!',
        choices: [
          {
            id: cId(5, 4, 1),
            turn_id: tId(5, 4),
            text: 'Install AnyDesk? NEVER! Screen-sharing apps give scammers full control of my phone!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 90,
            pressure_delta: -10,
            feedback:
              'MASTER DEFENCE! AnyDesk / TeamViewer / RustDesk let scammers watch your screen, read OTPs, and drain every banking app silently!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 6),
          },
          {
            id: cId(5, 4, 2),
            turn_id: tId(5, 4),
            text: 'Installing AnyDesk and sharing the 9-digit session code so they fix the glitch.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'DISASTER TRAP! Once you share an AnyDesk code and tap "Accept", the fraudster sees your SMS OTPs and takes over your banking apps!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 6),
          },
          {
            id: cId(5, 4, 3),
            turn_id: tId(5, 4),
            text: 'No remote access apps ever! Nobody needs to control my phone to pay me.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              '100% right! Legitimate support or buyers NEVER ask you to install screen-sharing software.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 5),
          },
        ],
      },
      {
        id: tId(5, 5),
        scenario_id: sId(5),
        turn_order: 5,
        is_final: false,
        scammer_message:
          'Dekho mere account se ₹9,000 cut gaya galti se! Ab main Army Police bhej raha hoon agar aapne ₹4,500 wapas nahi bheja abhi ke abhi! Screenshot dekho!',
        choices: [
          {
            id: cId(5, 5, 1),
            turn_id: tId(5, 5),
            text: 'Fake "accidental overpayment" screenshot! Check my real bank balance—nothing arrived!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 85,
            pressure_delta: -10,
            feedback:
              'Brilliant verification! Scammers send fake SMS/Photoshop screenshots of extra money sent. Always check your actual bank app balance!',
            red_flag_tag: 'urgency',
            next_turn_id: tId(5, 6),
          },
          {
            id: cId(5, 5, 2),
            turn_id: tId(5, 5),
            text: 'Oh sorry! Sending ₹4,500 back right away without checking my bank app.',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 25,
            feedback:
              'Never refund based on someone else’s screenshot or fake SMS! Verify inside your official bank passbook first.',
            red_flag_tag: 'urgency',
            next_turn_id: tId(5, 6),
          },
          {
            id: cId(5, 5, 3),
            turn_id: tId(5, 5),
            text: 'I don’t see any credit in my bank passbook. Contact your bank if it failed.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -5,
            feedback:
              'Calm and firm! Genuine failed debits auto-reverse through NPCI/banks—never manually.',
            red_flag_tag: 'fake_authority',
            next_turn_id: tId(5, 6),
          },
        ],
      },
      {
        id: tId(5, 6),
        scenario_id: sId(5),
        turn_order: 6,
        is_final: false,
        scammer_message:
          'Last step—call *401*9876543210# on your dialer to activate "Merchant Refund Line", bas 2 second lagega!',
        choices: [
          {
            id: cId(5, 6, 1),
            turn_id: tId(5, 6),
            text: '*401* is CALL FORWARDING! Dialing it forwards my bank OTP calls to the scammer!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 95,
            pressure_delta: -15,
            feedback:
              'ELITE KNOWLEDGE! Codes like *401* or **21* divert your calls & voice OTPs straight to the scammer’s phone! Never dial unknown MMI/USSD codes.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 7),
          },
          {
            id: cId(5, 6, 2),
            turn_id: tId(5, 6),
            text: 'Dialing *401*... maybe that refreshes my SIM network for the payment.',
            is_trap: true,
            money_delta: -25000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'TRAP! *401*<number># enables unconditional call forwarding to the scammer so they intercept call-based OTPs and WhatsApp hijack codes!',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 7),
          },
          {
            id: cId(5, 6, 3),
            turn_id: tId(5, 6),
            text: 'Refuse all dialer codes and terminate the transaction right now.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 80,
            pressure_delta: -10,
            feedback:
              'Smart! Never dial mysterious * or # codes dictated on a call.',
            red_flag_tag: 'suspicious_link',
            next_turn_id: tId(5, 7),
          },
        ],
      },
      {
        id: tId(5, 7),
        scenario_id: sId(5),
        turn_order: 7,
        is_final: true,
        scammer_message:
          'Aap bahut smart ban rahe ho! Abhi aapka OLX account report karke block karwa deta hoon!',
        choices: [
          {
            id: cId(5, 7, 1),
            turn_id: tId(5, 7),
            text: 'Block & report scammer on OLX, UPI app, and 1930 Cyber Helpline!',
            is_trap: false,
            money_delta: 0,
            xp_delta: 100,
            pressure_delta: -20,
            feedback:
              'SCAM-PROOF NINJA! You defeated QR traps, Collect Requests, AnyDesk, fake screenshots, AND *401* call forwarding!',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(5, 7, 2),
            turn_id: tId(5, 7),
            text: 'Wait, I’ll approve the ₹4,500 request just don’t ban my OLX account!',
            is_trap: true,
            money_delta: -15000,
            xp_delta: 0,
            pressure_delta: 30,
            feedback:
              'Never give in to petty threats at the end. No scammer has power over your account!',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
          {
            id: cId(5, 7, 3),
            turn_id: tId(5, 7),
            text: 'Check ##002# just to ensure call forwarding is off, block, and report on 1930.',
            is_trap: false,
            money_delta: 0,
            xp_delta: 100,
            pressure_delta: -20,
            feedback:
              'Pro tip! Dialing ##002# clears any accidental call forwarding, and reporting to 1930 helps freeze scammer UPI handles.',
            red_flag_tag: 'fear',
            next_turn_id: null,
          },
        ],
      },
    ],
  },
];

export const RED_FLAG_LABELS: Record<RedFlagTag, { label: string; tip: string }> = {
  urgency: {
    label: 'FAKE URGENCY',
    tip: 'Deadlines like "account blocks at 5 PM" stop you from thinking or verifying.',
  },
  fake_authority: {
    label: 'FAKE AUTHORITY',
    tip: 'Uniforms, RBI logos, and employee IDs on WhatsApp are easy to forge.',
  },
  fear: {
    label: 'FEAR & THREATS',
    tip: 'Threats of police, CIBIL damage, or arrest are pressure tactics—not law.',
  },
  greed: {
    label: 'EASY MONEY / GREED',
    tip: 'Unasked lotteries and high-pay zero-skill tasks always lead to upfront fee traps.',
  },
  secrecy: {
    label: 'FORCED SECRECY',
    tip: '"Tell nobody / lock your room" prevents friends or family from spotting the scam.',
  },
  otp_request: {
    label: 'OTP / UPI PIN',
    tip: 'Banks never ask for OTPs, and UPI PINs are ONLY for sending money—never receiving.',
  },
  suspicious_link: {
    label: 'MALICIOUS LINK / APP',
    tip: 'Unknown .apk files, phishing URLs, AnyDesk, and *401* codes hijack your phone.',
  },
};
