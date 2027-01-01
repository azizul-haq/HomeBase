import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { toast } from 'sonner';

export default function WorkspaceJoinShare({
  joinCode,
  workspaceName,
  workspaceSlug,
  compact = false,
}) {
  const { isBn } = useWorkspaceLang();
  const qrWrapperRef = useRef(null);
  const [copiedKey, setCopiedKey] = React.useState(null);

  if (!joinCode) {
    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-[13px] text-[#64748B]">
        {isBn ? 'এখনো কোনো জয়েন কোড তৈরি হয়নি।' : 'No join code assigned yet.'}
      </div>
    );
  }

  const signupUrl = workspaceSlug
    ? `${window.location.origin}/w/${encodeURIComponent(workspaceSlug)}/register`
    : `${window.location.origin}/register?join=${encodeURIComponent(joinCode)}`;
  const loginUrl = workspaceSlug
    ? `${window.location.origin}/w/${encodeURIComponent(workspaceSlug)}/login`
    : `${window.location.origin}/login?code=${encodeURIComponent(joinCode)}`;

  const handleCopy = async (text, key, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(msg);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      toast.error(isBn ? 'কপি করা যায়নি' : 'Could not copy');
    }
  };

  const handleDownloadQr = () => {
    const svgEl = qrWrapperRef.current?.querySelector('svg');
    if (!svgEl) return;
    const source = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HomeBase-QR-${joinCode}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(isBn ? 'QR ডাউনলোড হয়েছে' : 'QR downloaded');
  };

  return (
    <div
      className={`flex flex-col ${
        compact ? 'gap-4 items-center text-center' : 'md:flex-row md:items-start gap-6'
      }`}
    >
      {/* QR Code */}
      <div className="flex flex-col items-center gap-2.5 shrink-0">
        <div
          ref={qrWrapperRef}
          className="rounded-xl border border-[#E2E8F0] bg-white p-3"
        >
          <QRCodeSVG
            value={signupUrl}
            size={compact ? 160 : 144}
            fgColor="#0F172A"
            bgColor="#FFFFFF"
            level="M"
            includeMargin
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDownloadQr}
          className="h-8 px-3 text-[12.5px] font-medium gap-1.5 border-[#CBD5E1] rounded-lg text-[#334155]"
        >
          <Download className="h-3.5 w-3.5" />
          {isBn ? 'QR ডাউনলোড' : 'Download QR'}
        </Button>
      </div>

      {/* Code & Links */}
      <div className={`space-y-3.5 flex-1 min-w-0 ${compact ? 'w-full text-left' : ''}`}>
        {/* Join Code */}
        <div className="space-y-1">
          <div className="text-[12px] font-medium text-[#64748B]">
            {isBn ? 'জয়েন কোড' : 'Join Code'}
            {workspaceName ? ` · ${workspaceName}` : ''}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1.5 font-mono text-[15px] font-bold tracking-wider text-[#0F172A]">
              {joinCode}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                handleCopy(
                  joinCode,
                  'code',
                  isBn ? `কোড কপি হয়েছে: ${joinCode}` : `Copied ${joinCode}`
                )
              }
              className="h-9 px-3 gap-1.5 border-[#CBD5E1] rounded-lg text-[12.5px] text-[#334155]"
            >
              {copiedKey === 'code' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'code' ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}
            </Button>
          </div>
        </div>

        {/* Tenant Signup Link */}
        <div className="space-y-1">
          <div className="text-[12px] font-medium text-[#64748B]">
            {isBn ? 'নতুন ভাড়াটিয়া রেজিস্ট্রেশন লিংক' : 'Tenant Signup Link'}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[12px] text-[#334155] truncate">
              {signupUrl}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                handleCopy(
                  signupUrl,
                  'signup',
                  isBn ? 'রেজিস্ট্রেশন লিংক কপি হয়েছে' : 'Signup link copied'
                )
              }
              className="h-9 px-3 gap-1.5 border-[#CBD5E1] rounded-lg text-[12.5px] text-[#0F172A] shrink-0"
            >
              {copiedKey === 'signup' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'signup' ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}
            </Button>
          </div>
        </div>

        {/* Workspace Login Link */}
        <div className="space-y-1">
          <div className="text-[12px] font-medium text-[#64748B]">
            {isBn ? 'লগইন লিংক (ভাড়াটিয়া ও স্টাফ)' : 'Login Link (Tenants & Staff)'}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[12px] text-[#334155] truncate">
              {loginUrl}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                handleCopy(
                  loginUrl,
                  'login',
                  isBn ? 'লগইন লিংক কপি হয়েছে' : 'Login link copied'
                )
              }
              className="h-9 px-3 gap-1.5 border-[#CBD5E1] rounded-lg text-[12.5px] text-[#0F172A] shrink-0"
            >
              {copiedKey === 'login' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'login' ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
