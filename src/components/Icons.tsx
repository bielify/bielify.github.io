import React from 'react';
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBuildingBank,
  IconCalendarEvent,
  IconCar,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconClipboardCheck,
  IconClock,
  IconCloud,
  IconCopy,
  IconCreditCard,
  IconDatabase,
  IconDownload,
  IconEdit,
  IconFileText,
  IconFileUpload,
  IconList,
  IconLoader2,
  IconLock,
  IconLogout,
  IconMenu2,
  IconMessage,
  IconPackage,
  IconPalette,
  IconPhone,
  IconPlus,
  IconPrinter,
  IconRefresh,
  IconRotate,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconShoppingCart,
  IconSmartHome,
  IconTag,
  IconTool,
  IconTrash,
  IconUpload,
  IconWorld,
  IconX,
  type IconProps as TablerIconProps,
} from '@tabler/icons-react';

export interface IconProps extends Omit<TablerIconProps, 'stroke'> {
  strokeWidth?: number | string;
  stroke?: number | string;
}

const DEFAULT_STROKE = 1.85;

function wrap(
  Comp: React.ComponentType<TablerIconProps>,
  displayName: string
): React.FC<IconProps> {
  const Wrapped: React.FC<IconProps> = ({ strokeWidth, stroke, ...rest }) => (
    <Comp stroke={stroke ?? strokeWidth ?? DEFAULT_STROKE} {...rest} />
  );
  Wrapped.displayName = displayName;
  return Wrapped;
}

export const AlertCircle = wrap(IconAlertCircle, 'AlertCircle');
export const AlertTriangle = wrap(IconAlertTriangle, 'AlertTriangle');
export const ArrowLeft = wrap(IconArrowLeft, 'ArrowLeft');
export const ArrowRight = wrap(IconArrowRight, 'ArrowRight');
export const BarChart3 = wrap(IconChartBar, 'BarChart3');
export const CalendarDays = wrap(IconCalendarEvent, 'CalendarDays');
export const Car = wrap(IconCar, 'Car');
export const Check = wrap(IconCheck, 'Check');
export const CheckCircle2 = wrap(IconCircleCheck, 'CheckCircle2');
export const ChevronDown = wrap(IconChevronDown, 'ChevronDown');
export const ChevronLeft = wrap(IconChevronLeft, 'ChevronLeft');
export const ChevronRight = wrap(IconChevronRight, 'ChevronRight');
export const ClipboardCheck = wrap(IconClipboardCheck, 'ClipboardCheck');
export const Clock = wrap(IconClock, 'Clock');
export const Cloud = wrap(IconCloud, 'Cloud');
export const Copy = wrap(IconCopy, 'Copy');
export const CreditCard = wrap(IconCreditCard, 'CreditCard');
export const Database = wrap(IconDatabase, 'Database');
export const Download = wrap(IconDownload, 'Download');
export const Edit3 = wrap(IconEdit, 'Edit3');
export const FileText = wrap(IconFileText, 'FileText');
export const FileUp = wrap(IconFileUpload, 'FileUp');
export const Globe = wrap(IconWorld, 'Globe');
export const Landmark = wrap(IconBuildingBank, 'Landmark');
export const LayoutDashboard = wrap(IconSmartHome, 'LayoutDashboard');
export const List = wrap(IconList, 'List');
export const Loader2 = wrap(IconLoader2, 'Loader2');
export const Lock = wrap(IconLock, 'Lock');
export const LogOut = wrap(IconLogout, 'LogOut');
export const Menu = wrap(IconMenu2, 'Menu');
export const MessageSquare = wrap(IconMessage, 'MessageSquare');
export const Package = wrap(IconPackage, 'Package');
export const Palette = wrap(IconPalette, 'Palette');
export const Phone = wrap(IconPhone, 'Phone');
export const Plus = wrap(IconPlus, 'Plus');
export const Printer = wrap(IconPrinter, 'Printer');
export const RefreshCw = wrap(IconRefresh, 'RefreshCw');
export const RotateCcw = wrap(IconRotate, 'RotateCcw');
export const Search = wrap(IconSearch, 'Search');
export const Settings = wrap(IconSettings, 'Settings');
export const ShieldCheck = wrap(IconShieldCheck, 'ShieldCheck');
export const ShoppingCart = wrap(IconShoppingCart, 'ShoppingCart');
export const Tag = wrap(IconTag, 'Tag');
export const Trash2 = wrap(IconTrash, 'Trash2');
export const Upload = wrap(IconUpload, 'Upload');
export const Wrench = wrap(IconTool, 'Wrench');
export const X = wrap(IconX, 'X');
