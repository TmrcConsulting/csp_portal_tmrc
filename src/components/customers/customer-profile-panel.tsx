"use client";

import {
  Building2,
  Globe,
  Hash,
  Languages,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
  Users,
} from "lucide-react";
import type { CustomerDetail } from "@/types/partner-center";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/utils";

interface ProfileFieldProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}

function ProfileField({ icon: Icon, label, value, mono }: ProfileFieldProps) {
  return (
    <div className="profile-field group rounded-lg border bg-card/50 p-3 transition-colors hover:bg-accent/30">
      <div className="mb-1.5 flex items-center gap-2">
        <div className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-md">
          <Icon className="size-3.5" />
        </div>
        <span className="text-muted-foreground text-[11px] font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p
        className={`text-sm font-medium break-all ${mono ? "font-mono text-xs" : ""}`}
      >
        {value || "—"}
      </p>
    </div>
  );
}

interface CustomerProfilePanelProps {
  customer: CustomerDetail;
}

export function CustomerProfilePanel({ customer }: CustomerProfilePanelProps) {
  return (
    <div className="space-y-4">
      {/* Hero banner */}
      <div className="profile-hero relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/15 via-card to-card p-5">
        <div className="bg-primary/20 absolute -top-10 -right-10 size-40 rounded-full blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="size-16 border-2 border-primary/20 shadow-md">
            <AvatarFallback className="bg-primary/15 text-primary text-lg font-semibold">
              {getInitials(customer.companyName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-tight">
              {customer.companyName}
            </h2>
            <p className="text-muted-foreground mt-0.5 text-sm">{customer.domain}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="secondary" className="capitalize">
                {customer.relationship}
              </Badge>
              <Badge
                variant={customer.allowDelegatedAccess ? "success" : "outline"}
              >
                {customer.allowDelegatedAccess
                  ? "Delegated Access On"
                  : "Delegated Access Off"}
              </Badge>
            </div>
          </div>
          <div className="rounded-lg border bg-background/60 px-4 py-3 backdrop-blur-sm">
            <p className="text-muted-foreground text-[10px] uppercase tracking-wide">
              Tenant ID
            </p>
            <p className="mt-0.5 font-mono text-xs break-all">{customer.tenantId}</p>
          </div>
        </div>
      </div>

      {/* Organization */}
      <section className="space-y-2">
        <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <Building2 className="size-3.5" />
          Organization
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField icon={Building2} label="Company Name" value={customer.companyName} />
          <ProfileField icon={Globe} label="Domain" value={customer.domain} />
          <ProfileField icon={Hash} label="Partner ID" value={customer.associatedPartnerId} mono />
          <ProfileField icon={Shield} label="Relationship" value={customer.relationship} />
          <ProfileField
            icon={Users}
            label="Delegated Access"
            value={customer.allowDelegatedAccess ? "Enabled" : "Disabled"}
          />
          <ProfileField icon={Hash} label="Microsoft Tenant ID" value={customer.tenantId} mono />
        </div>
      </section>

      {/* Contact */}
      <section className="space-y-2">
        <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <User className="size-3.5" />
          Contact & Billing
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField icon={User} label="Contact Name" value={customer.contactName} />
          <ProfileField icon={Mail} label="Contact Email" value={customer.contactEmail} />
          <ProfileField icon={Phone} label="Phone Number" value={customer.phoneNumber} />
          <ProfileField icon={Languages} label="Culture" value={customer.culture} />
          <ProfileField icon={Languages} label="Language" value={customer.language} />
        </div>
      </section>

      {/* Address */}
      <section className="space-y-2">
        <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <MapPin className="size-3.5" />
          Address
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField icon={MapPin} label="Address Line 1" value={customer.addressLine1} />
          <ProfileField icon={MapPin} label="Address Line 2" value={customer.addressLine2} />
          <ProfileField icon={MapPin} label="City" value={customer.city} />
          <ProfileField icon={MapPin} label="State / Region" value={customer.state} />
          <ProfileField icon={MapPin} label="Country" value={customer.country} />
          <ProfileField icon={MapPin} label="Postal Code" value={customer.postalCode} />
        </div>
      </section>
    </div>
  );
}
