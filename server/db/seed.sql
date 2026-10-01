-- Seed file for Permissions & System Bill Types

-- Seed Permissions Catalog
INSERT INTO permissions (code, description) VALUES
('building.manage', 'Create, update, and manage buildings and floors'),
('unit.manage', 'Create, update, and manage units and vacant statuses'),
('tenant.manage', 'Create, update, and manage tenant records and family members'),
('agreement.manage', 'Create, update, renew, and terminate lease agreements'),
('invoice.manage', 'Generate, edit, and cancel monthly invoices'),
('payment.collect', 'Collect payments from tenants and generate receipts'),
('payment.void', 'Void existing payment receipts with mandatory reason'),
('meter.enter', 'Enter and update monthly meter readings'),
('expense.manage', 'Record and categorize operational expenses'),
('report.view', 'View financial, collection, due, and occupancy reports'),
('maintenance.manage', 'Assign mechanics and update maintenance requests'),
('complaint.manage', 'Review and resolve tenant complaints'),
('notice.manage', 'Publish, pin, and manage building notices'),
('staff.manage', 'Manage manager staff accounts and permissions')
ON CONFLICT (code) DO NOTHING;
