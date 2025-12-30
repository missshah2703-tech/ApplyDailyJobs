import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Search, Briefcase, Sparkles } from 'lucide-react';
import { allDesignations, designationCategories, popularDesignations } from '@/data/designations';

interface DesignationSelectorProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  id?: string;
  name?: string;
}

const DesignationSelector: React.FC<DesignationSelectorProps> = ({
  label,
  placeholder = "Search for job titles...",
  value,
  onChange,
  required = false,
  className = "",
  id = "designation",
  name = "designation"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter designations based on search term
  const filteredDesignations = allDesignations.filter(designation =>
    designation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get designations by category
  const getCategoryDesignations = (category: string) => {
    return designationCategories[category as keyof typeof designationCategories] || [];
  };

  // Handle designation selection
  const handleSelect = (designation: string) => {
    onChange(designation);
    setSearchTerm('');
    setIsOpen(false);
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setSearchTerm(newValue);
    setIsOpen(true);
    setSelectedCategory(null);
  };

  // Handle input focus
  const handleInputFocus = () => {
    setIsOpen(true);
    setSearchTerm(value);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
        setSelectedCategory(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="space-y-2 relative" ref={dropdownRef}>
      <Label htmlFor={id} className="flex items-center gap-2">
        <Briefcase className="w-4 h-4" />
        {label} {required && "*"}
      </Label>
      
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          name={name}
          value={value}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          required={required}
          className={`bg-background border-primary/30 focus:border-primary/60 focus:bg-background transition-all duration-300 hover:border-primary/40 pr-10 ${className}`}
          autoComplete="off"
        />
        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-card/95 backdrop-blur-sm border border-border rounded-lg shadow-xl max-h-96 overflow-hidden">
          <div className="max-h-96 overflow-y-auto">
            {/* Popular Designations */}
            {!searchTerm && !selectedCategory && (
              <div className="p-3 border-b border-border">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm font-medium text-foreground">Popular Choices</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {popularDesignations.slice(0, 8).map((designation) => (
                    <Badge
                      key={designation}
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground text-xs bg-primary/10 text-primary border-primary/20"
                      onClick={() => handleSelect(designation)}
                    >
                      {designation}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Categories */}
            {!searchTerm && !selectedCategory && (
              <div className="p-3">
                <div className="text-sm font-medium text-foreground mb-2">Browse by Category</div>
                <div className="grid grid-cols-1 gap-1">
                  {Object.keys(designationCategories).map((category) => (
                    <button
                      key={category}
                      className="text-left px-3 py-2 text-sm text-foreground hover:bg-primary/10 hover:text-primary rounded-md transition-all duration-200 group"
                      onClick={() => setSelectedCategory(category)}
                    >
                      <div className="flex items-center justify-between">
                        <span className="group-hover:font-medium">{category}</span>
                        <span className="text-xs text-muted-foreground group-hover:text-primary/70">
                          {getCategoryDesignations(category).length} roles
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category Designations */}
            {selectedCategory && !searchTerm && (
              <div className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-foreground">
                    {selectedCategory}
                  </span>
                  <button
                    className="text-xs text-primary hover:underline font-medium"
                    onClick={() => setSelectedCategory(null)}
                  >
                    ← Back to categories
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {getCategoryDesignations(selectedCategory).map((designation) => (
                    <button
                      key={designation}
                      className="text-left px-3 py-2 text-sm text-foreground hover:bg-primary/10 hover:text-primary rounded-md transition-all duration-200 hover:translate-x-1"
                      onClick={() => handleSelect(designation)}
                    >
                      {designation}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Results */}
            {searchTerm && (
              <div className="p-3">
                <div className="text-sm font-medium text-foreground mb-2">
                  Search Results ({filteredDesignations.length})
                </div>
                {filteredDesignations.length > 0 ? (
                  <div className="grid grid-cols-1 gap-1 max-h-64 overflow-y-auto">
                    {filteredDesignations.slice(0, 50).map((designation) => (
                      <button
                        key={designation}
                        className="text-left px-3 py-2 text-sm text-foreground hover:bg-primary/10 hover:text-primary rounded-md transition-all duration-200 hover:translate-x-1"
                        onClick={() => handleSelect(designation)}
                      >
                        <span dangerouslySetInnerHTML={{
                          __html: designation.replace(
                            new RegExp(`(${searchTerm})`, 'gi'),
                            '<mark class="bg-primary/20 text-primary px-1 rounded">$1</mark>'
                          )
                        }} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No designations found</p>
                    <p className="text-xs">Try searching with different keywords</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DesignationSelector;