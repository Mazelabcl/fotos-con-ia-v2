import { useState } from "react";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { History, ExternalLink, X, Calendar, Palette, Search, ArrowUp, ArrowDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Transformation } from "@shared/schema";

export default function GallerySection() {
  const [showAllModal, setShowAllModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [allTransformations, setAllTransformations] = useState<Transformation[]>([]);
  const ITEMS_PER_PAGE = 30;
  
  const { data: transformations, isLoading } = useQuery<Transformation[]>({
    queryKey: ["/api/transformations"],
    queryFn: async () => {
      const response = await fetch("/api/transformations?limit=6", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error("Failed to fetch transformations");
      }
      const data = await response.json();
      // Handle both old array format and new pagination format
      return data.transformations || data;
    },
  });

  // Query for paginated transformations when modal is open
  const { data: pageData, isLoading: isLoadingAll, refetch } = useQuery<{transformations: Transformation[], total: number}>({
    queryKey: ["/api/transformations", "paginated", currentPage, sortOrder],
    queryFn: async () => {
      const offset = (currentPage - 1) * ITEMS_PER_PAGE;
      const orderParam = sortOrder === "newest" ? "desc" : "asc";
      const response = await fetch(`/api/transformations?limit=${ITEMS_PER_PAGE}&offset=${offset}&order=${orderParam}`, {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error("Failed to fetch transformations");
      }
      const data = await response.json();
      return {
        transformations: data.transformations || data,
        total: data.total || data.length
      };
    },
    enabled: showAllModal, // Only fetch when modal is open
  });

  // Update allTransformations when new page data arrives
  React.useEffect(() => {
    if (pageData?.transformations) {
      if (currentPage === 1) {
        setAllTransformations(pageData.transformations);
      } else {
        setAllTransformations(prev => [...prev, ...pageData.transformations]);
      }
    }
  }, [pageData, currentPage]);

  // Reset when modal opens or sort order changes
  React.useEffect(() => {
    if (showAllModal) {
      setCurrentPage(1);
      setAllTransformations([]);
    }
  }, [showAllModal, sortOrder]);

  const handleViewImage = (imageUrl: string) => {
    window.open(imageUrl, '_blank');
  };

  // Filter and sort transformations
  const filteredTransformations = allTransformations?.filter(t => {
    const matchesSearch = searchTerm === "" || 
      t.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.model.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModel = modelFilter === "all" || t.model === modelFilter;
    return matchesSearch && matchesModel;
  }).sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    return sortOrder === "newest" ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
  });

  // Get unique models for filter dropdown
  const uniqueModels = Array.from(new Set(allTransformations?.map(t => t.model) || []));

  return (
    <Card className="mt-8 overflow-hidden">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <History className="mr-2 text-primary" size={20} />
          Recent Transformations
        </CardTitle>
        <p className="text-neutral-500 text-sm">Your latest AI-powered photo edits</p>
      </CardHeader>
      
      <CardContent className="p-6">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : transformations && transformations.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {transformations.map((transformation) => (
                <div 
                  key={transformation.id} 
                  className="group cursor-pointer"
                  onClick={() => handleViewImage(transformation.processedImageUrl)}
                >
                  <div className="aspect-square bg-neutral-200 rounded-lg overflow-hidden">
                    <img 
                      src={transformation.processedImageUrl} 
                      alt={`Transformation: ${transformation.prompt}`}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
                      loading="lazy"
                      style={{ objectPosition: 'center top' }}
                    />
                  </div>
                  <div className="mt-1">
                    <p className="text-xs text-neutral-500 truncate">
                      {transformation.prompt.substring(0, 20)}...
                    </p>
                    {transformation.model && (
                      <p className="text-xs text-neutral-400 truncate">
                        {transformation.model.replace('flux-', '').replace('-', ' ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="text-center mt-6">
              <Button 
                variant="ghost" 
                className="text-primary hover:text-blue-600"
                onClick={() => setShowAllModal(true)}
              >
                View All Transformations
                <ExternalLink className="ml-1" size={14} />
              </Button>
            </div>
          </>
        ) : (
          <div className="text-center py-8">
            <History className="mx-auto mb-4 text-neutral-400" size={48} />
            <p className="text-neutral-500 font-medium">No transformations yet</p>
            <p className="text-sm text-neutral-400">Start by capturing and transforming your first photo</p>
          </div>
        )}
      </CardContent>
      
      {/* View All Transformations Modal */}
      <Dialog open={showAllModal} onOpenChange={setShowAllModal}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <div className="flex items-center">
                <History className="mr-2 text-primary" size={20} />
                All Transformations
                {pageData && (
                  <Badge variant="secondary" className="ml-2">
                    Showing {allTransformations.length} {pageData.total ? `of ${pageData.total}` : ''}
                  </Badge>
                )}
              </div>
            </DialogTitle>
            
            {/* Search and Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <Input
                  placeholder="Search prompts or models..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={modelFilter} onValueChange={setModelFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Models</SelectItem>
                  {uniqueModels.map(model => (
                    <SelectItem key={model} value={model}>
                      {model.replace('flux-', '').replace('-', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortOrder(sortOrder === "newest" ? "oldest" : "newest");
                  setCurrentPage(1);
                  setAllTransformations([]);
                }}
                className="flex items-center gap-2"
              >
                {sortOrder === "newest" ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
                {sortOrder === "newest" ? "Newest" : "Oldest"}
              </Button>
            </div>
          </DialogHeader>
          
          <div className="overflow-y-auto max-h-[70vh] pr-2">
            {isLoadingAll ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="aspect-square rounded-lg" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))}
              </div>
            ) : filteredTransformations && filteredTransformations.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {filteredTransformations.map((transformation) => (
                    <div 
                      key={transformation.id} 
                      className="group cursor-pointer space-y-2"
                      onClick={() => handleViewImage(transformation.processedImageUrl)}
                    >
                      <div className="aspect-square bg-neutral-200 rounded-lg overflow-hidden">
                        <img 
                          src={transformation.processedImageUrl} 
                          alt={`Transformation: ${transformation.prompt}`}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
                          loading="lazy"
                          style={{ objectPosition: 'center top' }}
                        />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-neutral-600 line-clamp-2">
                          {transformation.prompt}
                        </p>
                        <div className="flex items-center justify-between">
                          {transformation.model && (
                            <Badge variant="outline" className="text-xs">
                              <Palette className="w-3 h-3 mr-1" />
                              {transformation.model.replace('flux-', '').replace('-', ' ')}
                            </Badge>
                          )}
                          {transformation.createdAt && (
                            <span className="text-xs text-neutral-400 flex items-center">
                              <Calendar className="w-3 h-3 mr-1" />
                              {new Date(transformation.createdAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {pageData && allTransformations.length < (pageData.total || 0) && (
                  <div className="text-center mt-6">
                    <Button
                      onClick={() => setCurrentPage(prev => prev + 1)}
                      disabled={isLoadingAll}
                      variant="outline"
                      className="min-w-32"
                    >
                      {isLoadingAll ? "Loading..." : "Load More"}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <History className="mx-auto mb-4 text-neutral-400" size={48} />
                <p className="text-neutral-500 font-medium">No transformations found</p>
                <p className="text-sm text-neutral-400">Start creating your first transformation</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
