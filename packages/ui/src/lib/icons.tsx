/**
 * The few glyphs the components need, drawn on a 16px grid with a 1.5 stroke.
 * Inline so the package has no icon-library dependency; pass your own icons
 * where a component accepts them.
 */
import * as React from "react";

type IconProps = React.ComponentProps<"svg">;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      // A size even inside containers that don't set one; any size-* class still wins.
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const CheckIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 8.5l3 3 6-7" /></Icon>;
export const ChevronDownIcon = (p: IconProps) => <Icon {...p}><path d="M4 6l4 4 4-4" /></Icon>;
export const ChevronRightIcon = (p: IconProps) => <Icon {...p}><path d="M6 4l4 4-4 4" /></Icon>;
export const CloseIcon = (p: IconProps) => <Icon {...p}><path d="M4 4l8 8M12 4l-8 8" /></Icon>;
export const MinusIcon = (p: IconProps) => <Icon {...p}><path d="M4 8h8" /></Icon>;
export const DotIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="2.5" fill="currentColor" stroke="none" /></Icon>;

// Execution and trust & control.
export const CopyIcon = (p: IconProps) => <Icon {...p}><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" /></Icon>;
export const DownloadIcon = (p: IconProps) => <Icon {...p}><path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" /></Icon>;
export const ExternalLinkIcon = (p: IconProps) => <Icon {...p}><path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3" /></Icon>;
export const ReloadIcon = (p: IconProps) => <Icon {...p}><path d="M13 8a5 5 0 1 1-1.5-3.55M13 2.5v2.5h-2.5" /></Icon>;
export const StopIcon = (p: IconProps) => <Icon {...p}><rect x="4" y="4" width="8" height="8" rx="1" fill="currentColor" stroke="none" /></Icon>;
export const PauseIcon = (p: IconProps) => <Icon {...p}><path d="M5.5 3.5v9M10.5 3.5v9" /></Icon>;
export const PlayIcon = (p: IconProps) => <Icon {...p}><path d="M5 3.25v9.5L12.5 8z" fill="currentColor" /></Icon>;
export const RestoreIcon = (p: IconProps) => <Icon {...p}><path d="M3 8a5 5 0 1 0 1.5-3.55M3 2.5v2.5h2.5M8 5.5V8l1.75 1.75" /></Icon>;
export const GripIcon = (p: IconProps) => <Icon {...p}><path d="M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01" strokeWidth={2} /></Icon>;
export const PlusIcon = (p: IconProps) => <Icon {...p}><path d="M8 3.5v9M3.5 8h9" /></Icon>;
export const ArrowUpIcon = (p: IconProps) => <Icon {...p}><path d="M8 13V3M4 7l4-4 4 4" /></Icon>;
export const ArrowDownIcon = (p: IconProps) => <Icon {...p}><path d="M8 3v10M4 9l4 4 4-4" /></Icon>;
export const PencilIcon = (p: IconProps) => <Icon {...p}><path d="M10.5 3l2.5 2.5L6 12.5l-3 .5.5-3z" /></Icon>;
export const HandIcon = (p: IconProps) => <Icon {...p}><path d="M5.5 8V3.75a1 1 0 0 1 2 0V7.5M7.5 7V3a1 1 0 0 1 2 0v4M9.5 7V4a1 1 0 0 1 2 0v5a4.5 4.5 0 0 1-4.5 4.5h-.3a4 4 0 0 1-3.1-1.5L2.4 9.9a1 1 0 0 1 1.5-1.3L5.5 10" /></Icon>;

// Overlays and navigation.
export const SearchIcon = (p: IconProps) => <Icon {...p}><circle cx="7" cy="7" r="4.25" /><path d="M10.25 10.25L13.5 13.5" /></Icon>;
export const ChevronLeftIcon = (p: IconProps) => <Icon {...p}><path d="M10 4L6 8l4 4" /></Icon>;
export const ChevronUpIcon = (p: IconProps) => <Icon {...p}><path d="M4 10l4-4 4 4" /></Icon>;
export const ChevronsUpDownIcon = (p: IconProps) => <Icon {...p}><path d="M5 6l3-3 3 3M5 10l3 3 3-3" /></Icon>;
export const MoreHorizontalIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 8h.01M8 8h.01M12.5 8h.01" strokeWidth={2} /></Icon>;
export const PanelLeftIcon = (p: IconProps) => <Icon {...p}><rect x="2.5" y="3" width="11" height="10" rx="1.5" /><path d="M6.5 3v10" /></Icon>;

// Data display and feedback.
export const InfoIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="5.75" /><path d="M8 7.25v3.5M8 5.25h.01" /></Icon>;
export const CircleCheckIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="5.75" /><path d="M5.5 8.25l1.75 1.75L10.5 6.5" /></Icon>;
export const TriangleAlertIcon = (p: IconProps) => <Icon {...p}><path d="M7.13 2.75a1 1 0 0 1 1.74 0l5.2 9.25a1 1 0 0 1-.87 1.5H2.8a1 1 0 0 1-.87-1.5z" /><path d="M8 6.5v2.75M8 11.25h.01" /></Icon>;
export const OctagonAlertIcon = (p: IconProps) => <Icon {...p}><path d="M5.6 2.25h4.8l3.35 3.35v4.8l-3.35 3.35H5.6L2.25 10.4V5.6z" /><path d="M8 5.25V8.5M8 10.75h.01" /></Icon>;
export const SlidersIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6" /><circle cx="10" cy="5" r="1.5" /><circle cx="6" cy="11" r="1.5" /></Icon>;
export const InboxIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 9.5h3l1 1.5h3l1-1.5h3" /><path d="M4.25 3.5h7.5l1.75 6v3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-3z" /></Icon>;

// Forms & inputs.
export const CalendarIcon = (p: IconProps) => <Icon {...p}><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></Icon>;
export const UploadIcon = (p: IconProps) => <Icon {...p}><path d="M8 11V2.5M4.5 6L8 2.5 11.5 6M3 13.5h10" /></Icon>;
export const FileIcon = (p: IconProps) => <Icon {...p}><path d="M9 2H4.5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.5z" /><path d="M9 2v3.5h3.5" /></Icon>;

// Conversation.
export const ThumbsUpIcon = (p: IconProps) => <Icon {...p}><path d="M5 7v6.5H3a.5.5 0 0 1-.5-.5V7.5A.5.5 0 0 1 3 7zM5 7l2.5-4.5a1.5 1.5 0 0 1 1.5 1.75L8.6 6.5h3.4a1.5 1.5 0 0 1 1.47 1.8l-.9 4a1.5 1.5 0 0 1-1.47 1.2H5" /></Icon>;
export const ThumbsDownIcon = (p: IconProps) => <Icon {...p}><path d="M11 9V2.5h2a.5.5 0 0 1 .5.5v5.5a.5.5 0 0 1-.5.5zM11 9l-2.5 4.5a1.5 1.5 0 0 1-1.5-1.75L7.4 9.5H4a1.5 1.5 0 0 1-1.47-1.8l.9-4A1.5 1.5 0 0 1 4.9 2.5H11" /></Icon>;
export const MicIcon = (p: IconProps) => <Icon {...p}><rect x="6" y="2" width="4" height="7.5" rx="2" /><path d="M3.75 7.5a4.25 4.25 0 0 0 8.5 0M8 11.75V14" /></Icon>;
export const WrapTextIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 4h11M2.5 8h9a2 2 0 0 1 0 4H9M10.5 10.5L9 12l1.5 1.5M2.5 12h3.5" /></Icon>;
export const PaperclipIcon = (p: IconProps) => <Icon {...p}><path d="M13 7.5l-5.1 5.1a3 3 0 0 1-4.25-4.25L9 3a2 2 0 0 1 2.85 2.85L6.5 11.2a1 1 0 0 1-1.4-1.4l4.65-4.65" /></Icon>;
export const BellIcon = (p: IconProps) => <Icon {...p}><path d="M4 10.5V7a4 4 0 0 1 8 0v3.5l1 1.5H3z" /><path d="M6.75 13.75a1.5 1.5 0 0 0 2.5 0" /></Icon>;
export const MessageCircleIcon = (p: IconProps) => <Icon {...p}><path d="M13.5 7.75a5.5 5.25 0 0 1-7.9 4.7L2.5 13.5l1.05-2.9A5.1 5.1 0 0 1 2.5 7.75a5.5 5.25 0 0 1 11 0z" /></Icon>;

// Site kit.
export const GlobeIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="5.75" /><path d="M2.25 8h11.5M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25z" /></Icon>;
export const ArrowRightIcon = (p: IconProps) => <Icon {...p}><path d="M3 8h10M9 4l4 4-4 4" /></Icon>;

// Layout, type and media.
export const ImageOffIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 2.5l11 11M6 3h6.5a.5.5 0 0 1 .5.5V10M13 13H3.5a.5.5 0 0 1-.5-.5V3" /><path d="M3 11l3-3 2 2M9.5 8.5L10.5 7.5 13 10" /></Icon>;
export const SunIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="2.75" /><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" /></Icon>;
// Optically centred: a crescent's ink sits towards its closed side, so the outline is drawn half a unit up and right.
export const MoonIcon = (p: IconProps) => <Icon {...p}><path d="M13.5 9.1A5.25 5.25 0 1 1 6.9 2.5a4.25 4.25 0 0 0 6.6 6.6z" /></Icon>;
export const MonitorIcon = (p: IconProps) => <Icon {...p}><rect x="2" y="2.75" width="12" height="8.5" rx="1" /><path d="M5.5 13.75h5M8 11.25v2.5" /></Icon>;
export const VolumeIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 6v4h2.5l3.5 3V3L5 6z" /><path d="M10.75 5.75a3 3 0 0 1 0 4.5M12.5 4a5.5 5.5 0 0 1 0 8" /></Icon>;
export const VolumeOffIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 6v4h2.5l3.5 3V3L5 6z" /><path d="M10.5 6l3 4M13.5 6l-3 4" /></Icon>;
export const CaptionsIcon = (p: IconProps) => <Icon {...p}><rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.5" /><path d="M7 6.6a1.6 1.6 0 1 0 0 2.8M11.25 6.6a1.6 1.6 0 1 0 0 2.8" /></Icon>;
export const MaximizeIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" /></Icon>;
export const MinimizeIcon = (p: IconProps) => <Icon {...p}><path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5" /></Icon>;
export const ClockIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="5.75" /><path d="M8 5v3l2 1.25" /></Icon>;

// Tables.
export const ChevronsLeftIcon = (p: IconProps) => <Icon {...p}><path d="M8 4L4 8l4 4M12 4L8 8l4 4" /></Icon>;
export const ChevronsRightIcon = (p: IconProps) => <Icon {...p}><path d="M4 4l4 4-4 4M8 4l4 4-4 4" /></Icon>;
export const PinIcon = (p: IconProps) => <Icon {...p}><path d="M6 2.5h4M6.75 2.5v4L4.5 9h7L9.25 6.5v-4M8 9v4.5" /></Icon>;
export const EyeOffIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 2.5l11 11M6.6 6.65a2 2 0 0 0 2.75 2.75M4.4 4.45C3.2 5.25 2.3 6.5 1.75 8c1 2.75 3.4 4.5 6.25 4.5 1.2 0 2.3-.3 3.25-.85M7 3.6c.33-.07.66-.1 1-.1 2.85 0 5.25 1.75 6.25 4.5a6.9 6.9 0 0 1-1.3 2.2" /></Icon>;
export const FilterIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 3.5h11L9.25 8.5v4l-2.5 1v-5z" /></Icon>;
export const ArrowLeftIcon = (p: IconProps) => <Icon {...p}><path d="M13 8H3M7 4L3 8l4 4" /></Icon>;
export const GroupIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 3.5h11M5 6.5h8.5M5 9.5h8.5M2.5 12.5h11M2.5 6.5v3" /></Icon>;
export const BookmarkIcon = (p: IconProps) => <Icon {...p}><path d="M4.5 2.5h7v11L8 10.75 4.5 13.5z" /></Icon>;

/* Carousels */
export const ZoomInIcon = (p: IconProps) => <Icon {...p}><circle cx="7" cy="7" r="4.25" /><path d="M10.25 10.25L13.5 13.5M5.25 7h3.5M7 5.25v3.5" /></Icon>;
export const ZoomOutIcon = (p: IconProps) => <Icon {...p}><circle cx="7" cy="7" r="4.25" /><path d="M10.25 10.25L13.5 13.5M5.25 7h3.5" /></Icon>;

// File categories (dnd-files): the FileIcon outline with a mark for what is inside.
const fileOutline = "M9 2H4.5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.5zM9 2v3.5h3.5";
export const FileImageIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><circle cx="6.5" cy="8.25" r=".75" /><path d="M3.5 12.25l2.75-2.25 2 1.75 1.25-1 3 2.25" /></Icon>;
export const FileVideoIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M6.75 8.25v4l3.25-2z" /></Icon>;
export const FileAudioIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><circle cx="6.5" cy="11.5" r="1" /><path d="M7.5 11.5V8l2.5-.75" /></Icon>;
export const FileTextIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M5.75 8h4.5M5.75 10h4.5M5.75 12h2.5" /></Icon>;
export const FilePdfIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M5.75 8h2.5M5.75 10h1.75" /><circle cx="9.75" cy="11" r="1.25" /></Icon>;
export const FileSheetIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M5.25 7.75h5.5v4.5h-5.5zM5.25 10h5.5M8 7.75v4.5" /></Icon>;
export const FileArchiveIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M7.25 3v1.25M8.25 4.75V6M7.25 6.5v1.25" /><rect x="6.75" y="8.75" width="2" height="2.5" rx=".5" /></Icon>;
export const FileCodeIcon = (p: IconProps) => <Icon {...p}><path d={fileOutline} /><path d="M6.75 8.5L5.25 10l1.5 1.5M9.25 8.5l1.5 1.5-1.5 1.5" /></Icon>;
export const FolderIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" /></Icon>;
export const ImageIcon = (p: IconProps) => <Icon {...p}><rect x="2.5" y="3" width="11" height="10" rx="1.5" /><circle cx="6" cy="6.5" r="1" /><path d="M2.5 11.5l3.5-3 2.5 2 1.5-1.25 3.5 2.75" /></Icon>;
export const StarIcon = (p: IconProps) => <Icon {...p}><path d="M8 2.5l1.65 3.4 3.75.5-2.7 2.6.65 3.7L8 10.95 4.65 12.7l.65-3.7-2.7-2.6 3.75-.5z" /></Icon>;
export const TrashIcon = (p: IconProps) => <Icon {...p}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8" /></Icon>;
export const PhoneIcon = (p: IconProps) => <Icon {...p}><path d="M5.6 2.5H4.1a1.3 1.3 0 0 0-1.3 1.4c.5 5.1 4.2 8.8 9.3 9.3a1.3 1.3 0 0 0 1.4-1.3v-1.5a1 1 0 0 0-.76-.97l-1.84-.46a1 1 0 0 0-.95.26l-.8.8a7.6 7.6 0 0 1-3.2-3.2l.8-.8a1 1 0 0 0 .26-.95l-.46-1.84A1 1 0 0 0 5.6 2.5z" /></Icon>;
export const PhoneOffIcon = (p: IconProps) => <Icon {...p}><path d="M9.95 11.65a9.3 9.3 0 0 0 2.15.55 1.3 1.3 0 0 0 1.4-1.3v-1.5a1 1 0 0 0-.76-.97l-1.84-.46a1 1 0 0 0-.95.26l-.3.3M6.7 7.5a7.4 7.4 0 0 1-.9-1.3l.8-.8a1 1 0 0 0 .26-.95l-.46-1.84A1 1 0 0 0 5.6 2.5H4.1a1.3 1.3 0 0 0-1.3 1.4 9.6 9.6 0 0 0 2.4 5.5" /><path d="M2.5 13.5l11-11" /></Icon>;

// Reviews
export const FlagIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 14V2.75M3.5 3h8.25l-1.75 3 1.75 3H3.5" /></Icon>;
export const ReplyIcon = (p: IconProps) => <Icon {...p}><path d="M6.5 4L3 7.5 6.5 11M3 7.5h6a4 4 0 0 1 4 4v1" /></Icon>;
export const LanguagesIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 4h6M5.5 2.5V4M7.25 4C6.6 6.6 4.9 8.4 2.75 9.5M4 6.25c.75 1.5 2 2.6 3.5 3.25M8.5 13.5l2.5-6 2.5 6M9.25 11.75h3.5" /></Icon>;
export const QuoteIcon = (p: IconProps) => <Icon {...p}><path d="M3 11.5c0-3 .75-5 3-6.25M3 8.5h2.75v3H3zM9 11.5c0-3 .75-5 3-6.25M9 8.5h2.75v3H9z" /></Icon>;

/* Account */
export const MailIcon = (p: IconProps) => <Icon {...p}><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="M2.5 4.5L8 8.75l5.5-4.25" /></Icon>;
export const KeyIcon = (p: IconProps) => <Icon {...p}><circle cx="5.5" cy="10.5" r="3" /><path d="M7.6 8.4L13.5 2.5M11.5 4.5l1.5 1.5M9.75 6.25l1.25 1.25" /></Icon>;
export const LockIcon = (p: IconProps) => <Icon {...p}><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" /></Icon>;
export const ShieldCheckIcon = (p: IconProps) => <Icon {...p}><path d="M8 1.75l5 2v4c0 3.1-2.1 5.4-5 6.5-2.9-1.1-5-3.4-5-6.5v-4z" /><path d="M5.75 8l1.6 1.6 2.9-3.1" /></Icon>;
export const UserIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="5.25" r="2.75" /><path d="M2.75 13.75a5.25 5.25 0 0 1 10.5 0" /></Icon>;
export const UsersIcon = (p: IconProps) => <Icon {...p}><circle cx="6" cy="5.5" r="2.5" /><path d="M1.5 13.5a4.5 4.5 0 0 1 9 0M10.5 3.2a2.5 2.5 0 0 1 0 4.6M12.25 9.6a4.5 4.5 0 0 1 2.25 3.9" /></Icon>;
export const UserPlusIcon = (p: IconProps) => <Icon {...p}><circle cx="6.5" cy="5.25" r="2.75" /><path d="M1.5 13.75a5 5 0 0 1 8.4-3.65M12.5 8.5v5M10 11h5" /></Icon>;
export const LogOutIcon = (p: IconProps) => <Icon {...p}><path d="M6 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1H6M10.5 11L13.5 8l-3-3M13.5 8H6" /></Icon>;
export const SettingsIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="2" /><path d="M8 1.75v1.5M8 12.75v1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M1.75 8h1.5M12.75 8h1.5M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" /><circle cx="8" cy="8" r="4.5" /></Icon>;
export const LaptopIcon = (p: IconProps) => <Icon {...p}><rect x="3" y="3" width="10" height="7" rx="1" /><path d="M1.5 12.75h13" /></Icon>;
export const SmartphoneIcon = (p: IconProps) => <Icon {...p}><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.5" /><path d="M7.25 11.75h1.5" /></Icon>;
export const TabletIcon = (p: IconProps) => <Icon {...p}><rect x="3" y="1.75" width="10" height="12.5" rx="1.5" /><path d="M7.25 11.75h1.5" /></Icon>;
export const PasskeyIcon = (p: IconProps) => <Icon {...p}><circle cx="6" cy="5" r="2.75" /><path d="M1.5 13.5a4.5 4.5 0 0 1 7-3.75" /><circle cx="12" cy="8.5" r="1.75" /><path d="M12 10.25v3.5M12 12.25h1.25" /></Icon>;
export const IdCardIcon = (p: IconProps) => <Icon {...p}><rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.5" /><circle cx="5.5" cy="7.25" r="1.25" /><path d="M3.75 10.5a1.9 1.9 0 0 1 3.5 0M9.25 6.75h3M9.25 9.25h2" /></Icon>;
export const CameraIcon = (p: IconProps) => <Icon {...p}><path d="M2 5.5a1 1 0 0 1 1-1h2l1-1.5h4l1 1.5h2a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" /><circle cx="8" cy="8.5" r="2.25" /></Icon>;
export const PrinterIcon = (p: IconProps) => <Icon {...p}><path d="M4.5 5.5V2.5h7v3M4.5 11.5h-1a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1" /><rect x="4.5" y="9.5" width="7" height="4" rx=".5" /></Icon>;
export const BuildingIcon = (p: IconProps) => <Icon {...p}><path d="M3 14V3a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v11M10 6.5h2a1 1 0 0 1 1 1V14M1.75 14h12.5M5.5 4.75h2M5.5 7.25h2M5.5 9.75h2" /></Icon>;

/* Media transport: previous and next track, repeat (all / one), shuffle, a playlist and a music note. */
export const SkipBackIcon = (p: IconProps) => <Icon {...p}><path d="M12.5 3.5v9L6 8z" fill="currentColor" /><path d="M3.5 3.5v9" /></Icon>;
export const SkipForwardIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 3.5v9L10 8z" fill="currentColor" /><path d="M12.5 3.5v9" /></Icon>;
export const RepeatIcon = (p: IconProps) => <Icon {...p}><path d="M11 1.75l1.75 1.75L11 5.25M12.75 3.5H5a2.5 2.5 0 0 0-2.5 2.5v1M5 14.25L3.25 12.5 5 10.75M3.25 12.5H11a2.5 2.5 0 0 0 2.5-2.5V9" /></Icon>;
export const RepeatOneIcon = (p: IconProps) => <Icon {...p}><path d="M11 1.75l1.75 1.75L11 5.25M12.75 3.5H5a2.5 2.5 0 0 0-2.5 2.5v1M5 14.25L3.25 12.5 5 10.75M3.25 12.5H11a2.5 2.5 0 0 0 2.5-2.5V9" /><path d="M7.4 7.1l.85-.6v3.25" strokeWidth={1.25} /></Icon>;
export const ShuffleIcon = (p: IconProps) => <Icon {...p}><path d="M11.5 2.5l2 2-2 2M11.5 9.5l2 2-2 2M2.5 4.5h2.25c1.4 0 2.2.7 2.9 1.9l1.7 3.2c.7 1.2 1.5 1.9 2.9 1.9h1.25M2.5 11.5h2.25c.8 0 1.4-.25 1.9-.7M9.35 5.2c.5-.45 1.1-.7 1.9-.7h2.25" /></Icon>;
export const ListMusicIcon = (p: IconProps) => <Icon {...p}><path d="M2.5 4h7M2.5 7.5h7M2.5 11h4" /><circle cx="11" cy="12" r="1.5" /><path d="M12.5 12V5.5l1.5-.5" /></Icon>;
export const MusicIcon = (p: IconProps) => <Icon {...p}><circle cx="4.75" cy="11.75" r="1.75" /><circle cx="11.25" cy="10.25" r="1.75" /><path d="M6.5 11.75V4l6.5-1.5v7.75" /></Icon>;
/** A speech bubble with lines of text and a note: lyrics. */
export const LyricsIcon = (p: IconProps) => <Icon {...p}><path d="M3 2.75h10a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H7.25L4.5 13.5v-2.25H3a1 1 0 0 1-1-1v-6.5a1 1 0 0 1 1-1z" /><path d="M4.75 5.5h4M4.75 8h2.5" /><circle cx="10.25" cy="8.25" r=".9" /><path d="M11.15 8.25V5l1.1.4" /></Icon>;
