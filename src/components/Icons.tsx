import React from 'react';
import {
  ArrowCounterClockwise,
  ArrowLeft as PhArrowLeft,
  ArrowRight as PhArrowRight,
  ArrowsClockwise,
  Bank,
  CalendarDots,
  Car as PhCar,
  CaretDown,
  CaretLeft,
  CaretRight,
  ChartBar,
  ChatCircle,
  Check as PhCheck,
  CheckCircle,
  CircleNotch,
  ClipboardText,
  Clock as PhClock,
  Cloud as PhCloud,
  Copy as PhCopy,
  CreditCard as PhCreditCard,
  Database as PhDatabase,
  DownloadSimple,
  FileArrowUp,
  FileText as PhFileText,
  GearSix,
  Globe as PhGlobe,
  House,
  List as PhList,
  Lock as PhLock,
  MagnifyingGlass,
  Package as PhPackage,
  Palette as PhPalette,
  PencilSimple,
  Phone as PhPhone,
  Plus as PhPlus,
  Printer as PhPrinter,
  ShieldCheck as PhShieldCheck,
  ShoppingCart as PhShoppingCart,
  SignOut,
  Tag as PhTag,
  Trash,
  UploadSimple,
  Warning,
  WarningCircle,
  Wrench as PhWrench,
  X as PhX,
  type IconProps as PhIconProps,
} from '@phosphor-icons/react';

export interface IconProps extends Omit<PhIconProps, 'weight'> {
  strokeWidth?: number | string;
  weight?: PhIconProps['weight'];
}

function wrap(
  Comp: React.ComponentType<PhIconProps>,
  displayName: string,
  defaultWeight: PhIconProps['weight'] = 'duotone'
): React.FC<IconProps> {
  const Wrapped: React.FC<IconProps> = ({ strokeWidth: _sw, weight = defaultWeight, ...rest }) => (
    <Comp weight={weight} {...rest} />
  );
  Wrapped.displayName = displayName;
  return Wrapped;
}

export const AlertCircle = wrap(WarningCircle, 'AlertCircle');
export const AlertTriangle = wrap(Warning, 'AlertTriangle');
export const ArrowLeft = wrap(PhArrowLeft, 'ArrowLeft');
export const ArrowRight = wrap(PhArrowRight, 'ArrowRight');
export const BarChart3 = wrap(ChartBar, 'BarChart3');
export const CalendarDays = wrap(CalendarDots, 'CalendarDays');
export const Car = wrap(PhCar, 'Car');
export const Check = wrap(PhCheck, 'Check', 'bold');
export const CheckCircle2 = wrap(CheckCircle, 'CheckCircle2');
export const ChevronDown = wrap(CaretDown, 'ChevronDown', 'bold');
export const ChevronLeft = wrap(CaretLeft, 'ChevronLeft', 'bold');
export const ChevronRight = wrap(CaretRight, 'ChevronRight', 'bold');
export const ClipboardCheck = wrap(ClipboardText, 'ClipboardCheck');
export const Clock = wrap(PhClock, 'Clock');
export const Cloud = wrap(PhCloud, 'Cloud');
export const Copy = wrap(PhCopy, 'Copy');
export const CreditCard = wrap(PhCreditCard, 'CreditCard');
export const Database = wrap(PhDatabase, 'Database');
export const Download = wrap(DownloadSimple, 'Download');
export const Edit3 = wrap(PencilSimple, 'Edit3');
export const FileText = wrap(PhFileText, 'FileText');
export const FileUp = wrap(FileArrowUp, 'FileUp');
export const Globe = wrap(PhGlobe, 'Globe');
export const Landmark = wrap(Bank, 'Landmark');
export const LayoutDashboard = wrap(House, 'LayoutDashboard');
export const List = wrap(PhList, 'List');
export const Loader2 = wrap(CircleNotch, 'Loader2', 'bold');
export const Lock = wrap(PhLock, 'Lock');
export const LogOut = wrap(SignOut, 'LogOut');
export const Menu = wrap(PhList, 'Menu', 'bold');
export const MessageSquare = wrap(ChatCircle, 'MessageSquare');
export const Package = wrap(PhPackage, 'Package');
export const Palette = wrap(PhPalette, 'Palette');
export const Phone = wrap(PhPhone, 'Phone');
export const Plus = wrap(PhPlus, 'Plus', 'bold');
export const Printer = wrap(PhPrinter, 'Printer');
export const RefreshCw = wrap(ArrowsClockwise, 'RefreshCw');
export const RotateCcw = wrap(ArrowCounterClockwise, 'RotateCcw');
export const Search = wrap(MagnifyingGlass, 'Search');
export const Settings = wrap(GearSix, 'Settings');
export const ShieldCheck = wrap(PhShieldCheck, 'ShieldCheck');
export const ShoppingCart = wrap(PhShoppingCart, 'ShoppingCart');
export const Tag = wrap(PhTag, 'Tag');
export const Trash2 = wrap(Trash, 'Trash2');
export const Upload = wrap(UploadSimple, 'Upload');
export const Wrench = wrap(PhWrench, 'Wrench');
export const X = wrap(PhX, 'X', 'bold');
