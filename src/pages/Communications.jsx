import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LayoutDashboard, MessageSquare, Bell, Building2, DollarSign, ShieldAlert } from 'lucide-react';
import CommsOpsDashboard from '@/components/comms/CommsOpsDashboard';
import CommTemplatesManager from '@/components/comms/CommTemplatesManager';
import CountyContactsManager from '@/components/comms/CountyContactsManager';
import CommsRemindersQueue from '@/components/comms/CommsRemindersQueue';
import CommsPaymentsQueue from '@/components/comms/CommsPaymentsQueue';
import EscalationRulesManager from '@/components/comms/EscalationRulesManager';

export default function Communications() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-1">Operations</div>
        <h1 className="font-display text-4xl">Communications Center</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Claimant messaging, county correspondence, reminders, payment tracking, and escalations.
        </p>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="flex flex-wrap h-auto gap-0.5 w-full max-w-3xl mb-6">
          <TabsTrigger value="dashboard"><LayoutDashboard className="w-3.5 h-3.5 mr-1.5" /> Dashboard</TabsTrigger>
          <TabsTrigger value="reminders"><Bell className="w-3.5 h-3.5 mr-1.5" /> Reminders</TabsTrigger>
          <TabsTrigger value="payments"><DollarSign className="w-3.5 h-3.5 mr-1.5" /> Payments</TabsTrigger>
          <TabsTrigger value="templates"><MessageSquare className="w-3.5 h-3.5 mr-1.5" /> Templates</TabsTrigger>
          <TabsTrigger value="county_contacts"><Building2 className="w-3.5 h-3.5 mr-1.5" /> County Contacts</TabsTrigger>
          <TabsTrigger value="escalation_rules"><ShieldAlert className="w-3.5 h-3.5 mr-1.5" /> Escalation Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <CommsOpsDashboard />
        </TabsContent>

        <TabsContent value="reminders">
          <CommsRemindersQueue />
        </TabsContent>

        <TabsContent value="payments">
          <CommsPaymentsQueue />
        </TabsContent>

        <TabsContent value="templates">
          <CommTemplatesManager />
        </TabsContent>

        <TabsContent value="county_contacts">
          <CountyContactsManager />
        </TabsContent>

        <TabsContent value="escalation_rules">
          <EscalationRulesManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}