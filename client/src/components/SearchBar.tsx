import { Search } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useSearch } from "@/hooks/use-blockchain";
import { useDebounce } from "@/hooks/use-debounce"; // We'll assume a debounce hook exists or implement simple one

function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const debouncedQuery = useDebounceValue(query, 500);
  const { data, isLoading } = useSearch(debouncedQuery);
  const [, setLocation] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (item: any) => {
    setIsOpen(false);
    setQuery("");
    
    if (item.type === 'block') {
      setLocation(`/block/${item.data.height}`);
    } else if (item.type === 'transaction') {
      setLocation(`/tx/${item.data.hash}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && data && data.type !== 'none') {
      handleSelect(data);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full group">
      <div className={`
        flex items-center px-4 py-2.5 rounded-xl border transition-all duration-200
        ${isOpen 
          ? "bg-background border-primary ring-2 ring-primary/10 shadow-lg" 
          : "bg-muted/50 border-transparent hover:bg-background hover:border-border/80 hover:shadow-sm"
        }
      `}>
        <Search className={`w-4 h-4 mr-3 transition-colors ${isOpen ? "text-primary" : "text-muted-foreground"}`} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search by block height, hash, or tx..."
          className="bg-transparent border-none outline-none text-sm w-full placeholder:text-muted-foreground/70"
        />
        {isLoading && (
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin ml-2" />
        )}
      </div>

      {/* Results Dropdown */}
      {isOpen && query.length > 0 && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-popover border border-border rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          {!data || isLoading ? (
             <div className="p-4 text-center text-sm text-muted-foreground">
               {isLoading ? "Searching..." : "Type at least 3 characters"}
             </div>
          ) : data.type === 'none' ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No results found for "{query}"
            </div>
          ) : (
            <div className="py-2">
              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Best Match
              </div>
              <button
                onClick={() => handleSelect(data)}
                className="w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors flex items-center gap-3"
              >
                <div className={`
                  w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                  ${data.type === 'block' ? 'bg-blue-500/10 text-blue-600' : 'bg-green-500/10 text-green-600'}
                `}>
                  {data.type === 'block' ? 'Bk' : 'Tx'}
                </div>
                <div>
                  <div className="font-medium text-foreground">
                    {data.type === 'block' ? `Block #${data.data.height}` : 'Transaction'}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono truncate max-w-[200px] sm:max-w-xs">
                    {data.type === 'block' ? data.data.hash : data.data.hash}
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
