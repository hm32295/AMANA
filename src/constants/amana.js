export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  DISTRIBUTOR: 'distributor',
};

export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

export function isAdminRole(role) {
  return role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN;
}

export const PERMISSIONS = {
  MANAGE_DONATION_TYPES: 'MANAGE_DONATION_TYPES',
  MANAGE_DONATIONS: 'MANAGE_DONATIONS',
  MANAGE_BENEFICIARIES: 'MANAGE_BENEFICIARIES',
  APPROVE_BENEFICIARY_REQUESTS: 'APPROVE_BENEFICIARY_REQUESTS',
  MANAGE_DISTRIBUTORS: 'MANAGE_DISTRIBUTORS',
  MANAGE_ALLOCATIONS: 'MANAGE_ALLOCATIONS',
  MANAGE_ASSIGNMENTS: 'MANAGE_ASSIGNMENTS',
  MANAGE_CUSTODY: 'MANAGE_CUSTODY',
  MANAGE_DISTRIBUTIONS: 'MANAGE_DISTRIBUTIONS',
  MANAGE_RECONCILIATION: 'MANAGE_RECONCILIATION',
  VIEW_REPORTS: 'VIEW_REPORTS',
  MANAGE_SETTINGS: 'MANAGE_SETTINGS',
  VIEW_AUDIT_LOGS: 'VIEW_AUDIT_LOGS',
  MANAGE_ADMINS: 'MANAGE_ADMINS',
};

export const PERMISSION_LIST = [
  { key: PERMISSIONS.MANAGE_DONATION_TYPES, labelAr: 'إدارة أنواع التبرعات', labelEn: 'Manage Donation Types' },
  { key: PERMISSIONS.MANAGE_DONATIONS, labelAr: 'إدارة واستلام التبرعات', labelEn: 'Manage Donations' },
  { key: PERMISSIONS.MANAGE_BENEFICIARIES, labelAr: 'إدارة المستفيدين والأسر', labelEn: 'Manage Beneficiaries' },
  { key: PERMISSIONS.APPROVE_BENEFICIARY_REQUESTS, labelAr: 'مراجعة واعتماد طلبات المستفيدين', labelEn: 'Approve Beneficiary Requests' },
  { key: PERMISSIONS.MANAGE_DISTRIBUTORS, labelAr: 'إدارة المندوبين', labelEn: 'Manage Distributors' },
  { key: PERMISSIONS.MANAGE_ALLOCATIONS, labelAr: 'تخصيص المساعدات', labelEn: 'Manage Allocations' },
  { key: PERMISSIONS.MANAGE_ASSIGNMENTS, labelAr: 'إدارة تكليفات التوزيع الجماعية', labelEn: 'Manage Bulk Assignments' },
  { key: PERMISSIONS.MANAGE_CUSTODY, labelAr: 'إدارة العهد المالية والعينية', labelEn: 'Manage Custody' },
  { key: PERMISSIONS.MANAGE_DISTRIBUTIONS, labelAr: 'متابعة الصرف والاستثناءات', labelEn: 'Manage Distributions' },
  { key: PERMISSIONS.MANAGE_RECONCILIATION, labelAr: 'إدارة التسويات والدفتر المالي', labelEn: 'Manage Reconciliation' },
  { key: PERMISSIONS.VIEW_REPORTS, labelAr: 'عرض وتصدير التقارير', labelEn: 'View Reports' },
  { key: PERMISSIONS.MANAGE_SETTINGS, labelAr: 'إعدادات التحقق والتنظيم', labelEn: 'Manage Settings' },
  { key: PERMISSIONS.VIEW_AUDIT_LOGS, labelAr: 'عرض سجل المراجعة', labelEn: 'View Audit Logs' },
  { key: PERMISSIONS.MANAGE_ADMINS, labelAr: 'إدارة حسابات المشرفين', labelEn: 'Manage Admins' },
];

export const UNIT_TYPES = [
  { key: 'cash', labelAr: 'نقدي (ج.م)', labelEn: 'Cash (EGP)' },
  { key: 'in_kind', labelAr: 'عيني (كمية / وحدات)', labelEn: 'In-Kind (Quantity)' },
];

export const ASSIGNMENT_STATUSES = [
  { key: 'assigned', labelAr: 'مُكلف', labelEn: 'Assigned', tone: 'info' },
  { key: 'in_progress', labelAr: 'جاري التنفيذ', labelEn: 'In Progress', tone: 'info' },
  { key: 'partially_completed', labelAr: 'مكتمل جزئياً', labelEn: 'Partially Completed', tone: 'warning' },
  { key: 'completed', labelAr: 'مكتمل', labelEn: 'Completed', tone: 'success' },
  { key: 'failed', labelAr: 'متعذر التسليم', labelEn: 'Failed', tone: 'danger' },
  { key: 'requires_approval', labelAr: 'يتطلب موافقة', labelEn: 'Requires Approval', tone: 'warning' },
  { key: 'reassigned', labelAr: 'معاد تكليفه', labelEn: 'Reassigned', tone: 'muted' },
  { key: 'cancelled', labelAr: 'ملغي', labelEn: 'Cancelled', tone: 'muted' },
];

export const USER_STATUS_META = [
  { key: 'pending_verification', labelAr: 'بانتظار تفعيل البريد', labelEn: 'Pending Verification', tone: 'warning' },
  { key: 'active', labelAr: 'نشط', labelEn: 'Active', tone: 'success' },
  { key: 'inactive', labelAr: 'غير نشط', labelEn: 'Inactive', tone: 'danger' },
  { key: 'suspended', labelAr: 'موقوف', labelEn: 'Suspended', tone: 'danger' },
];

export const ECONOMIC_STATUS_OPTIONS = [
  { key: 'POOR', labelAr: 'فقير', labelEn: 'Poor' },
  { key: 'VERY_POOR', labelAr: 'معدم / شديد الفقر', labelEn: 'Very Poor / Destitute' },
  { key: 'LOW_INCOME', labelAr: 'دخل محدود', labelEn: 'Low Income' },
  { key: 'NO_INCOME', labelAr: 'بدون دخل', labelEn: 'No Income' },
  { key: 'UNEMPLOYED', labelAr: 'عاطل عن العمل', labelEn: 'Unemployed' },
  { key: 'LIMITED_INCOME', labelAr: 'دخل موسمي / متقطع', labelEn: 'Limited / Seasonal Income' },
  { key: 'OTHER', labelAr: 'أخرى', labelEn: 'Other' },
];

export const SOCIAL_STATUS_OPTIONS = [
  { key: 'SINGLE', labelAr: 'أعزب / غير متزوج', labelEn: 'Single' },
  { key: 'MARRIED', labelAr: 'متزوج / متزوجة', labelEn: 'Married' },
  { key: 'DIVORCED', labelAr: 'مطلق / مطلقة', labelEn: 'Divorced' },
  { key: 'WIDOWED', labelAr: 'أرمل / أرملة', labelEn: 'Widowed' },
  { key: 'SEPARATED', labelAr: 'منفصل / منفصلة', labelEn: 'Separated' },
  { key: 'OTHER', labelAr: 'أخرى', labelEn: 'Other' },
];

export const PRIMARY_CASE_TYPE_OPTIONS = [
  { key: 'ORPHAN', labelAr: 'يتيم', labelEn: 'Orphan' },
  { key: 'CHRONIC_ILLNESS', labelAr: 'مرض مزمن', labelEn: 'Chronic Illness' },
  { key: 'DISABILITY', labelAr: 'إعاقة', labelEn: 'Disability' },
  { key: 'ELDERLY', labelAr: 'مسن / كبار السن', labelEn: 'Elderly' },
  { key: 'SPECIAL_NEEDS', labelAr: 'احتياجات خاصة', labelEn: 'Special Needs' },
  { key: 'OTHER', labelAr: 'أخرى', labelEn: 'Other' },
];

export const BENEFICIARY_CONDITIONS = [
  { key: 'poor', labelAr: 'فقير', labelEn: 'Poor' },
  { key: 'low_income', labelAr: 'دخل محدود', labelEn: 'Low Income' },
  { key: 'orphan', labelAr: 'يتيم', labelEn: 'Orphan' },
  { key: 'widow', labelAr: 'أرملة', labelEn: 'Widow' },
  { key: 'divorced_vulnerable', labelAr: 'مطلقة / أولى بالرعاية', labelEn: 'Divorced / Vulnerable' },
  { key: 'chronic_illness', labelAr: 'مرض مزمن', labelEn: 'Chronic Illness' },
  { key: 'disability', labelAr: 'إعاقة', labelEn: 'Disability' },
  { key: 'medical_treatment', labelAr: 'علاج طبي', labelEn: 'Medical Treatment' },
  { key: 'emergency', labelAr: 'ظروف طارئة', labelEn: 'Emergency' },
  { key: 'other', labelAr: 'أخرى', labelEn: 'Other' },
];

export const ERROR_CODE_MESSAGES_AR = {
  VALIDATION_ERROR: 'يرجى التحقق من صحة البيانات المدخلة',
  INVALID_CLASSIFICATION: 'قيمة التصنيف المختارة غير صالحة',
  INVALID_PHONE: 'رقم الهاتف المصري غير صحيح (11 رقماً يبدأ بـ 01)',
  INVALID_NATIONAL_ID: 'الرقم القومي يجب أن يتكون من 14 رقماً صحيحاً',
  DUPLICATE_NATIONAL_ID: 'الرقم القومي مسجل مسبقاً في النظام',
  DUPLICATE_RECORD: 'يوجد سجل مطابق مسبقاً، يرجى التحقق من عدم التكرار',
  ALREADY_APPROVED: 'تم اعتماد هذا الطلب مسبقاً',
  ALREADY_REJECTED: 'لا يمكن اعتماد طلب مرفوض تاريخياً',
  ALREADY_COMPLETED: 'تم إتمام وتأكيد هذه العملية مسبقاً',
  ALREADY_SUBMITTED_FOR_APPROVAL: 'تم رفع هذه العملية لموافقة الإدارة بالفعل',
  UNAUTHORIZED_DISTRIBUTOR: 'هذه المهمة غير مخصصة لحسابك الحالي',
  DISTRIBUTOR_INACTIVE: 'حساب المندوب غير مفعل حالياً',
  BENEFICIARY_NOT_APPROVED: 'أهلية المستفيد غير معتمدة للصرف',
  INSUFFICIENT_ALLOCATION: 'الرصيد المتبقي في التخصيص لا يكفي لإتمام الصرف',
  INSUFFICIENT_CUSTODY: 'رصيد عهدتك المتاح لا يكفي لإتمام هذا الصرف',
  VERIFICATION_REQUIRED: 'يجب إتمام التحقق المطلوب (OTP / QR) قبل تأكيد التسليم',
  INVALID_VERIFICATION_CODE: 'رمز التحقق المدخل غير صحيح',
  VERIFICATION_EXPIRED: 'انتهت صلاحية رمز التحقق، يرجى إعادة الإرسال',
  VERIFICATION_LOCKED: 'تم إيقاف التحقق لتجاوز الحد الأقصى للمحاولات',
  HANDOVER_CONFIRMATION_REQUIRED: 'يجب تأكيد تسليم المساعدة فعلياً يداً بيد',
  INVALID_STATUS_TRANSITION: 'الحالة الحالية للعملية لا تسمح بهذا الإجراء',
  WRITE_CONFLICT: 'تزامن تعديل على نفس السجل، يرجى المحاولة مرة أخرى',
};

export const PAYMENT_METHODS = [
  { key: 'cash', labelAr: 'نقدي', labelEn: 'Cash' },
  { key: 'bank_transfer', labelAr: 'تحويل بنكي', labelEn: 'Bank Transfer' },
  { key: 'instapay', labelAr: 'إنستاباي', labelEn: 'InstaPay' },
  { key: 'vodafone_cash', labelAr: 'محفظة إلكترونية', labelEn: 'Mobile Wallet' },
  { key: 'check', labelAr: 'شيك', labelEn: 'Check' },
  { key: 'in_kind_delivery', labelAr: 'توريد عيني', labelEn: 'In-Kind Delivery' },
];

export const VERIFICATION_MODES = [
  { key: 'OTP', labelAr: 'رمز تحقق عبر الهاتف (OTP)', labelEn: 'Phone OTP Verification' },
  { key: 'QR_CODE', labelAr: 'مسح رمز الاستجابة السريعة (QR)', labelEn: 'QR Code Verification' },
  { key: 'NONE', labelAr: 'بدون تحقق إلكتروني (تسليم مباشر)', labelEn: 'No Electronic Verification' },
];

export const ELIGIBILITY_STATUSES = [
  { key: 'PENDING_REVIEW', labelAr: 'قيد المراجعة', labelEn: 'Pending Review', tone: 'warning' },
  { key: 'APPROVED', labelAr: 'معتمد', labelEn: 'Approved', tone: 'success' },
  { key: 'REJECTED', labelAr: 'مرفوض', labelEn: 'Rejected', tone: 'danger' },
  { key: 'SUSPENDED', labelAr: 'موقوف', labelEn: 'Suspended', tone: 'danger' },
  { key: 'REQUIRES_REASSESSMENT', labelAr: 'يتطلب إعادة تقييم', labelEn: 'Requires Reassessment', tone: 'info' },
];

export const REQUEST_STATUSES = [
  { key: 'PENDING_REVIEW', labelAr: 'بانتظار المراجعة', labelEn: 'Pending Review', tone: 'warning' },
  { key: 'UNDER_REVIEW', labelAr: 'قيد المراجعة', labelEn: 'Under Review', tone: 'info' },
  { key: 'NEEDS_MORE_INFORMATION', labelAr: 'يحتاج استكمال بيانات', labelEn: 'Needs More Info', tone: 'warning' },
  { key: 'APPROVED', labelAr: 'معتمد', labelEn: 'Approved', tone: 'success' },
  { key: 'REJECTED', labelAr: 'مرفوض', labelEn: 'Rejected', tone: 'danger' },
];

export const DISBURSEMENT_STATUSES = [
  { key: 'PENDING', labelAr: 'قيد الانتظار', labelEn: 'Pending', tone: 'muted' },
  { key: 'IN_PROGRESS', labelAr: 'جاري التنفيذ', labelEn: 'In Progress', tone: 'info' },
  { key: 'REQUIRES_APPROVAL', labelAr: 'بانتظار موافقة الإدارة', labelEn: 'Requires Approval', tone: 'warning' },
  { key: 'COMPLETED', labelAr: 'مكتمل', labelEn: 'Completed', tone: 'success' },
  { key: 'FAILED', labelAr: 'متعذر التسليم', labelEn: 'Failed', tone: 'danger' },
  { key: 'REJECTED', labelAr: 'مرفوض', labelEn: 'Rejected', tone: 'danger' },
  { key: 'REVERSED', labelAr: 'تم عكس القيد', labelEn: 'Reversed', tone: 'danger' },
  { key: 'CANCELLED', labelAr: 'ملغي', labelEn: 'Cancelled', tone: 'muted' },
];

// Active financial ledger types shown in dropdown filters (no Campaigns)
export const LEDGER_TYPES = [
  { key: 'DONATION_RECEIVED', labelAr: 'استلام تبرع', labelEn: 'Donation Received' },
  { key: 'FUND_ALLOCATION', labelAr: 'تخصيص مساعدة', labelEn: 'Fund Allocation' },
  { key: 'CUSTODY_TRANSFER', labelAr: 'تسليم عهدة لمندوب', labelEn: 'Custody Transfer' },
  { key: 'BENEFICIARY_DISBURSEMENT', labelAr: 'صرف لمستفيد', labelEn: 'Beneficiary Disbursement' },
  { key: 'CUSTODY_RETURN', labelAr: 'رد عهدة مالية/عينية', labelEn: 'Custody Return' },
  { key: 'TRANSACTION_REVERSAL', labelAr: 'قيد عكسي', labelEn: 'Transaction Reversal' },
  { key: 'APPROVED_ADJUSTMENT', labelAr: 'تسوية معتمدة', labelEn: 'Approved Adjustment' },
];

export const HISTORICAL_LEDGER_LABELS = {
  CAMPAIGN_FUNDING: { labelAr: 'قيد تاريخي محفوظ', labelEn: 'Historical Record' },
};

export const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'المنوفية',
  'القليوبية',
  'البحيرة',
  'الغربية',
  'بور سعيد',
  'دمياط',
  'الإسماعيلية',
  'السويس',
  'كفر الشيخ',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
];
