interface CategoryBadgeProps {
  name: string;
  onClick?: () => void;
  active?: boolean;
}

export default function CategoryBadge({ name, onClick, active = false }: CategoryBadgeProps) {
  const base = 'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium transition-colors';
  const style = active
    ? 'bg-blue-600 text-white'
    : 'border border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-600';

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${base} ${style} cursor-pointer`}>
        {name}
      </button>
    );
  }

  return <span className={`${base} ${style}`}>{name}</span>;
}
