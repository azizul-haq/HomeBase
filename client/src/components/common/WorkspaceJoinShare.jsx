import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, Link2, Download, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function WorkspaceJoinShare({
  joinCode,
  workspaceName,
  workspaceSlug,
  compact = false,
}) {
  const qrWrapperRef = useRef(null);
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedLoginLink, setCopiedLoginLink] = React.useState(false);

  if (!joinCode) {
    return (
      <div className="rounded-lg border border-dashed border-[#D4DCDF] bg-[#F8FAFB] p-6 text-center text-xs text-[#475569]">
        No Workspace Join Code assigned yet. Please regenerate or contact support.
      </div>
    );
  }

  const signupUrl = workspaceSlug
    ? `${window.location.origin}/w/${encodeURIComponent(workspaceSlug)}/register`
    : `${window.location.origin}/register?join=${encodeURIComponent(joinCode)}`;
  const loginUrl = workspaceSlug
    ? `${window.location.origin}/w/${encodeURIComponent(workspaceSlug)}/login`
    : `${window.location.origin}/login?code=${encodeURIComponent(joinCode)}`;

  const handleCopy = async (text, kind) => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === 'code') {
        setCopiedCode(true);
        toast.success(`Copied Join Code: ${joinCode}`);
        setTimeout(() => setCopiedCode(false), 1800);
      } else if (kind === 'login') {
        setCopiedLoginLink(true);
        toast.success('Copied Branded Workspace Login Link');
        setTimeout(() => setCopiedLoginLink(false), 1800);
      } else {
        setCopiedLink(true);
        toast.success('Copied Resident Signup Link');
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch (_) {
      toast.error('Could not copy to clipboard');
    }
  };

  const handleDownloadQr = () => {
    const svgEl = qrWrapperRef.current?.querySelector('svg');
    if (!svgEl) {
      toast.error('QR code is not ready yet');
      return;
    }
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HomeBase-Join-${joinCode}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Downloaded QR SVG for printing or sharing');
  };

  return (
    <div
      className={`flex flex-col ${
        compact ? 'gap-4 items-center text-center' : 'md:flex-row md:items-center gap-6'
      }`}
    >
      {/* Scannable QR Code */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <div
          ref={qrWrapperRef}
          className="rounded-xl border border-[#E5EAEB] bg-white p-3 shadow-sm"
        >
          <QRCodeSVG
            value={signupUrl}
            size={compact ? 168 : 148}
            fgColor="#122D2D"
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
          className="h-8 text-xs gap-1.5 border-[#E5EAEB]"
        >
          <Download className="h-3.5 w-3.5" />
          Download QR SVG
        </Button>
      </div>

      {/* Join Code & Share Link Details */}
      <div className={`space-y-3 flex-1 min-w-0 ${compact ? 'w-full' : ''}`}>
        <div className={compact ? 'space-y-1' : 'space-y-1'}>
          <div
            className={`text-[11px] font-bold uppercase tracking-wider text-[#334155] flex items-center gap-1.5 ${
              compact ? 'justify-center' : ''
            }`}
          >
            <QrCode className="h-3.5 w-3.5 text-[#147A6E]" />
            Building Join Code &amp; Permanent Links
          </div>
          {workspaceName && (
            <p className="text-xs text-[#475569]">
              Residents scanning this QR or using the code below will apply directly to{' '}
              <span className="font-semibold text-[#0F172A]">{workspaceName}</span>.
            </p>
          )}
        </div>

        <div
          className={`flex flex-wrap items-center gap-2 ${
            compact ? 'justify-center' : ''
          }`}
        >
          <span className="inline-flex items-center rounded-lg bg-[#E6F4F2] border border-[#147A6E]/25 px-3.5 py-2 font-mono text-base font-bold tracking-wider text-[#0F766E]">
            {joinCode}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleCopy(joinCode, 'code')}
            className="gap-1.5 border-[#E5EAEB]"
          >
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedCode ? 'Copied' : 'Copy Code'}
          </Button>
        </div>

        {/* Signup Link Preview & Copy Button */}
        <div className="space-y-1.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] px-3 py-2 font-mono text-[11px] text-[#475569] truncate text-left">
              {signupUrl}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => handleCopy(signupUrl, 'link')}
              className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white shrink-0"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              {copiedLink ? 'Link Copied' : 'Copy Resident Signup Link'}
            </Button>
          </div>
          <p className="text-[11px] text-[#475569]">
            Print this QR for your building lobby or share the signup link via WhatsApp so only your prospective tenants see your buildings.
          </p>
        </div>

        {/* Branded Workspace Login Link */}
        <div className="space-y-1.5 pt-2 border-t border-[#E5EAEB]">
          <div className="text-[11px] font-semibold text-[#334155]">
            Branded Workspace Login Link
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] px-3 py-2 font-mono text-[11px] text-[#475569] truncate text-left">
              {loginUrl}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleCopy(loginUrl, 'login')}
              className="gap-1.5 border-[#147A6E]/35 text-[#147A6E] hover:bg-[#E6F4F1] shrink-0"
            >
              {copiedLoginLink ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              {copiedLoginLink ? 'Copied!' : 'Copy Workspace Login Link'}
            </Button>
          </div>
          <p className="text-[11px] text-[#475569]">
            Share with your staff &amp; existing tenants for branded building login. Updating your Workspace Name in License &amp; Branding updates this login screen automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
