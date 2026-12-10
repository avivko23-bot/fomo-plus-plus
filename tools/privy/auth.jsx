/* Fomo+ terminal · Privy auth bridge.
   Mounts Privy (React) off-screen and exposes a tiny plain-JS API on window.FomoAuth, so the vanilla
   terminal can drive Google / Discord / Telegram / email / SMS login with its own buttons and open Privy's wallet modal.
   Only the public App ID lives here. The App Secret is server-side only and must never be bundled. */
import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { PrivyProvider, usePrivy, useLogin, useLoginWithEmail, useLoginWithSms, useLoginWithTelegram, useLoginWithOAuth, useLogout, useAddFunds } from '@privy-io/react-auth';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';

const APP_ID = 'cmxgxraby01vf0gl3drd42hie';
const api = (window.FomoAuth = window.FomoAuth || {});
const emit = (type, detail) => window.dispatchEvent(new CustomEvent('fomo:auth', { detail: Object.assign({ type }, detail || {}) }));

function norm(u, method) {
  if (!u) return null;
  const acc = u.linkedAccounts || [];
  const ext = acc.filter((a) => a.type === 'wallet' && a.walletClientType !== 'privy');
  const w = ext[0] || null;
  const email = (u.email && u.email.address) || (u.google && u.google.email) || (u.apple && u.apple.email) || (u.discord && u.discord.email) || null;
  const handle = (u.telegram && (u.telegram.username ? '@' + u.telegram.username : u.telegram.firstName)) || (u.discord && u.discord.username) || (u.phone && u.phone.number) || null;
  const via = method || (u.google ? 'google' : u.apple ? 'apple' : u.discord ? 'discord' : u.telegram ? 'telegram' : u.email ? 'email' : u.phone ? 'sms' : w ? 'wallet' : 'privy');
  return {
    id: u.id, privy: true, method: via, email, handle,
    addr: w ? w.address : '', chain: w ? (w.chainType === 'solana' ? 'solana' : 'ethereum') : null,
    wallet: w ? (w.walletClientType || 'wallet') : via, t: Date.now()
  };
}

function Bridge() {
  const { ready, authenticated, user, getAccessToken } = usePrivy();
  const method = useRef(null);
  const cb = {
    onComplete: (r) => emit('login', { user: norm(r.user, r.loginMethod || method.current), isNew: !!r.isNewUser }),
    onError: (err) => emit('error', { error: String(err && (err.message || err)) })
  };
  const { initOAuth } = useLoginWithOAuth(cb);
  const { sendCode, loginWithCode } = useLoginWithEmail(cb);
  const sms = useLoginWithSms(cb);
  const tg = useLoginWithTelegram(cb);
  const { login } = useLogin(cb);
  const { logout } = useLogout({ onSuccess: () => emit('logout') });
  const { addFunds } = useAddFunds();

  useEffect(() => {
    Object.assign(api, {
      oauth: (provider) => { method.current = provider; return initOAuth({ provider }); },
      emailSend: (email) => { method.current = 'email'; return sendCode({ email }); },
      emailVerify: (code) => loginWithCode({ code }),
      smsSend: (phoneNumber) => { method.current = 'sms'; return sms.sendCode({ phoneNumber }); },
      smsVerify: (code) => sms.loginWithCode({ code }),
      telegram: () => { method.current = 'telegram'; return tg.login(); },
      wallet: () => { method.current = 'wallet'; login({ loginMethods: ['wallet'], walletChainType: 'ethereum-and-solana' }); },
      logout: () => logout(),
      // card checkout through Privy's onramp partners, paying into the user's deposit address at fomo+ custody
      addFunds: ({ address, chain, asset, amount }) => addFunds({ destination: { address, chain, asset }, fiat: { defaultAmount: String(amount || ''), preferredPaymentMethod: 'CREDIT_DEBIT_CARD' } }),
      token: () => getAccessToken()
    });
  });
  useEffect(() => {
    if (!ready) return;
    api.ready = true;
    emit('state', { user: authenticated ? norm(user) : null });
  }, [ready, authenticated, user]);
  return null;
}

const config = {
  loginMethods: ['email', 'sms', 'google', 'discord', 'telegram', 'wallet'],
  appearance: {
    theme: 'dark', accentColor: '#5b5df2', logo: location.origin + '/logo/icon-192.png', landingHeader: 'log in or sign up',
    walletList: ['phantom', 'metamask', 'solflare'], walletChainType: 'ethereum-and-solana', showWalletLoginFirst: true
  },
  externalWallets: { solana: { connectors: toSolanaWalletConnectors() } },
  // deposits go to fomo+ company custody, not to Privy wallets, so no embedded wallets are created
  embeddedWallets: { ethereum: { createOnLogin: 'off' }, solana: { createOnLogin: 'off' } }
};

const el = document.createElement('div');
el.id = 'privy-root';
document.body.appendChild(el);
createRoot(el).render(<PrivyProvider appId={APP_ID} config={config}><Bridge /></PrivyProvider>);
api.loaded = true;
