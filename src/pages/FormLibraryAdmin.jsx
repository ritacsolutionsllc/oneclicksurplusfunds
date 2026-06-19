import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Navigate } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Library, AlertTriangle, List } from 'lucide-react';
import { toast } from 'sonner';
import FormLibraryIndex from '@/components/formlibrary/FormLibraryIndex';
import FormRecordDetail from '@/components/formlibrary/FormRecordDetail';
import FormRecordForm from '@/components/formlibrary/FormRecordForm';
import VerificationQueue from '@/components/formlibrary/VerificationQueue';

export default function FormLibraryAdmin() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [view, setView] = useState('index'); // 'index' | 'detail' | 'new' | 'edit'
  const [selectedForm, setSelectedForm] = useState(null);
  const [tab, setTab] = useState('library');

  const saveForm = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountyFormRecord.update(data.id, data)
      : base44.entities.CountyFormRecord.create(data),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['county_form_records'] });
      setSelectedForm(result);
      setView('detail');
      toast.success('Form record saved');
    },
  });

  if (user && user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const handleSelectForm = (form) => { setSelectedForm(form); setView('detail'); };
  const handleNewForm = () => { setSelectedForm(null); setView('new'); };
  const handleEdit = (form) => { setSelectedForm(form); setView('edit'); };
  const handleBack = () => { setView('index'); setSelectedForm(null); };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 animate-fade-in">
      <div className="mb-6">
        <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Admin · Rule Engine</div>
        <h1 className="font-display text-3xl mt-1 flex items-center gap-2">
          <Library className="w-7 h-7 text-primary" />
          County Form Library
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Centralized source-of-truth for official county forms, source verification, rule evidence, and PDF mapper sync status.
        </p>
      </div>

      {view === 'new' && (
        <FormRecordForm
          record={null}
          onSave={(data) => saveForm.mutate(data)}
          onCancel={handleBack}
          isSaving={saveForm.isPending}
        />
      )}

      {view === 'edit' && selectedForm && (
        <FormRecordForm
          record={selectedForm}
          onSave={(data) => saveForm.mutate(data)}
          onCancel={() => setView('detail')}
          isSaving={saveForm.isPending}
        />
      )}

      {view === 'detail' && selectedForm && (
        <FormRecordDetail
          form={selectedForm}
          onBack={handleBack}
          onEdit={handleEdit}
        />
      )}

      {view === 'index' && (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="library"><List className="w-3.5 h-3.5 mr-1.5" />Form Library</TabsTrigger>
            <TabsTrigger value="queue"><AlertTriangle className="w-3.5 h-3.5 mr-1.5" />Verification Queue</TabsTrigger>
          </TabsList>
          <TabsContent value="library" className="mt-4">
            <FormLibraryIndex onSelectForm={handleSelectForm} onNewForm={handleNewForm} />
          </TabsContent>
          <TabsContent value="queue" className="mt-4">
            <VerificationQueue onSelectForm={handleSelectForm} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}