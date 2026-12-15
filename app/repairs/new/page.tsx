"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, ArrowLeft, Upload, X } from 'lucide-react';
import { QRScanner } from '@/features/repairs/components/QRScanner';
import { COMPLAINT_OPTIONS, OTHER_REPAIR_ISSUES, OTHER_REPAIR_PREFIX, SOLUTION_OPTIONS, OTHER_SOLUTION } from '@/features/repairs/constants';

const AFTERSALES_HANDLERS = [
  'KELVIN OLOO',
  'MAURINE ODHIOMBO',
  'ELVIS NANDWA',
  'PATRICK ROTICH',
  'ABISTANY SHEILA',
  'CYNTHIA KIZITO',
  'MAXWELL NYABUTO',
  'KIOKO MUSYOKA',
  'other',
];

export default function NewRepairPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerType: '',
    aftersalesHandler: '',
    aftersalesHandlerDetails: '',
    givenOut: false,
    technicianId: '',
    deviceModel: '',
    imei: '',
    phoneNumber: '',
    city: '',
    region: '',
    complaint: '',
    otherRepairIssue: '',
    otherRepairIssueDetails: '',
    faultType: '',
    repairType: 'hardware',
    financialService: 'cash',
    warrantyStatus: 'out_of_warranty',
    dateReceived: new Date().toISOString().split('T')[0],
    solution: '',
    solutionOtherDetails: '',
    remarks: '',
    paid: false,
    paymentConfirmation: '',
    photoFront: '',
    photoBack: '',
    photoRepair: '',
    photoFinalQA: '',
  });

  const [photoPreview, setPhotoPreview] = useState({
    photoFront: '',
    photoBack: '',
    photoRepair: '',
    photoFinalQA: '',
  });

  useEffect(() => {
    fetch('/api/technicians')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setTechnicians(data);
      })
      .catch(err => console.error('Error fetching technicians:', err));
  }, []);

  const handlePhotoChange = (field: string, file: File | null) => {
    if (!file) {
      setFormData({ ...formData, [field]: '' });
      setPhotoPreview({ ...photoPreview, [field]: '' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setFormData({ ...formData, [field]: base64 });
      setPhotoPreview({ ...photoPreview, [field]: base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.complaint) {
      toast.error('Please select a complaint');
      return;
    }
    if (formData.complaint === 'Other Repairs' && (!formData.otherRepairIssue.trim() || (formData.otherRepairIssue === 'Other' && !formData.otherRepairIssueDetails.trim()))) {
      toast.error('Please select or enter the specific Other Repairs issue');
      return;
    }
    if (!formData.aftersalesHandler || (formData.aftersalesHandler === 'other' && !formData.aftersalesHandlerDetails.trim())) {
      toast.error('Please select an Onfon aftersale handler');
      return;
    }
    if (formData.warrantyStatus === 'out_of_warranty' && formData.paid && !formData.paymentConfirmation.trim()) {
      toast.error('Please enter the payment confirmation message');
      return;
    }
    setLoading(true);

    try {
      const payload = {
        ...formData,
        customerType: formData.customerType || null,
        complaint: formData.complaint === 'Other Repairs'
          ? `${OTHER_REPAIR_PREFIX}${formData.otherRepairIssue === 'Other' ? formData.otherRepairIssueDetails.trim() : formData.otherRepairIssue.trim()}`
          : formData.complaint,
        aftersalesHandler: formData.aftersalesHandler === 'other' ? formData.aftersalesHandlerDetails.trim() : formData.aftersalesHandler,
        solution: formData.solution === OTHER_SOLUTION ? formData.solutionOtherDetails.trim() : formData.solution,
        paid: formData.warrantyStatus === 'out_of_warranty' ? formData.paid : false,
        paymentConfirmation: formData.warrantyStatus === 'out_of_warranty' && formData.paid ? formData.paymentConfirmation.trim() : null,
      };
      const response = await fetch('/api/repairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to create repair');
      
      const repair = result;
      toast.success(`Repair ${repair.repairNumber} created successfully`);
      router.push(`/repairs/${repair.id}`);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const PhotoUploadField = ({ label, field }: { label: string; field: string }) => (
    <div className="space-y-2">
      <Label htmlFor={field}>{label}</Label>
      <div className="flex gap-2">
        <div className="flex-1">
          <input
            type="file"
            id={field}
            accept="image/*"
            onChange={(e) => handlePhotoChange(field, e.target.files?.[0] || null)}
            className="hidden"
          />
          <label
            htmlFor={field}
            className="flex items-center justify-center w-full h-10 px-4 border border-input rounded-md bg-background hover:bg-accent cursor-pointer transition-colors"
          >
            <Upload className="h-4 w-4 mr-2" />
            <span className="text-sm">Choose Photo</span>
          </label>
        </div>
        {photoPreview[field as keyof typeof photoPreview] && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => handlePhotoChange(field, null)}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      {photoPreview[field as keyof typeof photoPreview] && (
        <div className="mt-2">
          <img
            src={photoPreview[field as keyof typeof photoPreview]}
            alt={label}
            className="h-24 w-24 object-cover rounded-md border border-input"
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-3xl font-bold">New Repair Job</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Repair Intake Form</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
            {/* Customer Information */}
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name *</Label>
              <Input 
                id="customerName" 
                value={formData.customerName} 
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="Full Name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Customer Phone *</Label>
              <Input 
                id="phoneNumber" 
                value={formData.phoneNumber} 
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerType">Customer Type *</Label>
              <Select
                value={formData.customerType || 'unmarked'}
                onValueChange={(value) => setFormData({ ...formData, customerType: value === 'unmarked' ? '' : value })}
              >
                <SelectTrigger id="customerType">
                  <SelectValue placeholder="Select customer type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unmarked">Not marked</SelectItem>
                  <SelectItem value="walk_in">Walk-in</SelectItem>
                  <SelectItem value="parcel">Parcel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="aftersalesHandler">Onfon Aftersale Handler *</Label>
              <Select
                value={formData.aftersalesHandler}
                onValueChange={(value) => setFormData({ ...formData, aftersalesHandler: value })}
              >
                <SelectTrigger id="aftersalesHandler">
                  <SelectValue placeholder="Select aftersale handler" />
                </SelectTrigger>
                <SelectContent>
                  {AFTERSALES_HANDLERS.map((handler) => (
                    <SelectItem key={handler} value={handler}>{handler === 'other' ? 'Other' : handler}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.aftersalesHandler === 'other' && (
                <Input
                  value={formData.aftersalesHandlerDetails}
                  onChange={(event) => setFormData({ ...formData, aftersalesHandlerDetails: event.target.value })}
                  placeholder="Enter handler name and details"
                  required
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="givenOut">Given Out?</Label>
              <Select
                value={formData.givenOut ? 'yes' : 'no'}
                onValueChange={(value) => setFormData({ ...formData, givenOut: value === 'yes' })}
              >
                <SelectTrigger id="givenOut"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="no">No</SelectItem>
                  <SelectItem value="yes">Yes</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Device Information */}
            <div className="space-y-2">
              <Label htmlFor="deviceModel">Device Model *</Label>
              <Input 
                id="deviceModel" 
                value={formData.deviceModel} 
                onChange={(e) => setFormData({ ...formData, deviceModel: e.target.value })}
                placeholder="e.g. iPhone 13"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="imei">IMEI Number *</Label>
              <div className="flex gap-2">
                <Input 
                  id="imei" 
                  value={formData.imei} 
                  onChange={(e) => setFormData({ ...formData, imei: e.target.value })}
                  placeholder="15-digit IMEI"
                  required
                />
                <QRScanner onScan={(text) => setFormData({ ...formData, imei: text })} />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input 
                id="city" 
                value={formData.city} 
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="region">Region *</Label>
              <Input 
                id="region" 
                value={formData.region} 
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                required
              />
            </div>

            {/* Repair Details */}
            <div className="space-y-2">
              <Label htmlFor="repairType">Repair Type *</Label>
              <Select 
                value={formData.repairType} 
                onValueChange={(value) => setFormData({ ...formData, repairType: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="software">Software</SelectItem>
                  <SelectItem value="hardware">Hardware</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="warrantyStatus">Warranty Status *</Label>
              <Select 
                value={formData.warrantyStatus} 
                onValueChange={(value) => setFormData({ ...formData, warrantyStatus: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in_warranty">In Warranty</SelectItem>
                  <SelectItem value="out_of_warranty">Out of Warranty</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="financialService">Financial Service *</Label>
              <Select 
                value={formData.financialService} 
                onValueChange={(value) => setFormData({ ...formData, financialService: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select service" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="loan">Loan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="faultType">Fault Category</Label>
              <Input 
                id="faultType" 
                value={formData.faultType} 
                onChange={(e) => setFormData({ ...formData, faultType: e.target.value })}
                placeholder="e.g. Screen, Battery, Charging"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="technicianId">Assigned Technician</Label>
              <Select 
                value={formData.technicianId} 
                onValueChange={(value) => setFormData({ ...formData, technicianId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select technician" />
                </SelectTrigger>
                <SelectContent>
                  {technicians.map((tech) => (
                    <SelectItem key={tech.id} value={tech.id.toString()}>
                      {tech.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateReceived">Date Received *</Label>
              <Input 
                id="dateReceived" 
                type="date"
                value={formData.dateReceived} 
                onChange={(e) => setFormData({ ...formData, dateReceived: e.target.value })}
                required
              />
            </div>

            {/* Complaint & Solution */}
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="complaint">Customer Complaint *</Label>
              <Select value={formData.complaint || 'unselected'} onValueChange={(value) => setFormData({ ...formData, complaint: value === 'unselected' ? '' : value, otherRepairIssue: value === 'Other Repairs' ? formData.otherRepairIssue : '', otherRepairIssueDetails: value === 'Other Repairs' ? formData.otherRepairIssueDetails : '' })}>
                <SelectTrigger id="complaint"><SelectValue placeholder="Select complaint" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unselected">Select complaint</SelectItem>
                  {COMPLAINT_OPTIONS.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                </SelectContent>
              </Select>
              {formData.complaint === 'Other Repairs' && (
                <div className="space-y-2 pt-2">
                  <Label htmlFor="otherRepairIssue">Specific Other Repairs Issue *</Label>
                  <Select value={formData.otherRepairIssue || 'unselected'} onValueChange={(value) => setFormData({ ...formData, otherRepairIssue: value === 'unselected' ? '' : value })}>
                    <SelectTrigger id="otherRepairIssue"><SelectValue placeholder="Select specific issue" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unselected">Select specific issue</SelectItem>
                      {OTHER_REPAIR_ISSUES.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {formData.otherRepairIssue === 'Other' && <Input value={formData.otherRepairIssueDetails} placeholder="Specify the other repair issue" onChange={(event) => setFormData({ ...formData, otherRepairIssueDetails: event.target.value })} required />}
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="solution">Solution</Label>
              <Select value={formData.solution || 'unselected'} onValueChange={(value) => setFormData({ ...formData, solution: value === 'unselected' ? '' : value })}>
                <SelectTrigger id="solution"><SelectValue placeholder="Select solution" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unselected">Select solution</SelectItem>
                  {SOLUTION_OPTIONS.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                  <SelectItem value={OTHER_SOLUTION}>{OTHER_SOLUTION}</SelectItem>
                </SelectContent>
              </Select>
              {formData.solution === OTHER_SOLUTION && <Input value={formData.solutionOtherDetails} onChange={(e) => setFormData({ ...formData, solutionOtherDetails: e.target.value })} placeholder="Specify the solution" required />}
            </div>

            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="remarks">Comments</Label>
              <Textarea id="remarks" value={formData.remarks} onChange={(e) => setFormData({ ...formData, remarks: e.target.value })} placeholder="Add repair comments..." rows={3} />
            </div>

            {formData.warrantyStatus === 'out_of_warranty' && <>
              <div className="space-y-2">
                <Label htmlFor="paid">Paid?</Label>
                <Select value={formData.paid ? 'yes' : 'no'} onValueChange={(value) => setFormData({ ...formData, paid: value === 'yes', paymentConfirmation: value === 'yes' ? formData.paymentConfirmation : '' })}>
                  <SelectTrigger id="paid"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="no">No</SelectItem><SelectItem value="yes">Yes</SelectItem></SelectContent>
                </Select>
              </div>
              {formData.paid && <div className="space-y-2 md:col-span-2">
                <Label htmlFor="paymentConfirmation">Payment Confirmation Message *</Label>
                <Textarea id="paymentConfirmation" value={formData.paymentConfirmation} onChange={(e) => setFormData({ ...formData, paymentConfirmation: e.target.value })} placeholder="Paste the confirmation message or payment reference" required rows={2} />
              </div>}
            </>}

            {/* Photos */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-semibold mb-4">Device Photos</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <PhotoUploadField label="Front Photo" field="photoFront" />
                <PhotoUploadField label="Back Photo" field="photoBack" />
                <PhotoUploadField label="Internal/Repair Photo" field="photoRepair" />
                <PhotoUploadField label="Final QA Photo" field="photoFinalQA" />
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="md:col-span-2 flex flex-col md:flex-row justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => router.back()} className="w-full md:w-auto">Cancel</Button>
              <Button type="submit" disabled={loading} className="w-full md:w-auto">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Repair Job
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
