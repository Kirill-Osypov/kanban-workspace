import { Copy, GripVertical, SquarePen, Plus, Trash2, type LucideProps } from 'lucide-react';

const DEFAULTS = { size: 16, 'aria-hidden': true } satisfies LucideProps;

export const EditIcon = (props: LucideProps) => <SquarePen {...DEFAULTS} {...props} />;
export const TrashIcon = (props: LucideProps) => <Trash2 {...DEFAULTS} {...props} />;
export const PlusIcon = (props: LucideProps) => <Plus {...DEFAULTS} {...props} />;
export const GripIcon = (props: LucideProps) => <GripVertical {...DEFAULTS} {...props} />;
export const CopyIcon = (props: LucideProps) => <Copy {...DEFAULTS} {...props} />;
