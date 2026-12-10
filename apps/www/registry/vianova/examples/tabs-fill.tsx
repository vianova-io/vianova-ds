import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/registry/vianova/ui/tabs";

/**
 * `fill` spreads the row across the space it is given, an equal share to each
 * tab and every label centred in its own.
 *
 * For the rows that own their width -- a side panel, a dialog, a sheet --
 * where a row that hugs its labels leaves the strip of `bg-muted` ragged
 * against the edge it sits in. A tab row the width of a page is the thing to
 * avoid: past a certain span a switcher reads as a navigation bar, and the
 * eye has to travel to find the second tab.
 */
export default function TabsFill() {
  return (
    <div className="bg-card w-full max-w-sm rounded-lg border p-3">
      <Tabs defaultValue="library">
        <TabsList fill aria-label="Zone source">
          <TabsTrigger value="library">Library</TabsTrigger>
          <TabsTrigger value="draw">Draw</TabsTrigger>
          <TabsTrigger value="import">Import</TabsTrigger>
        </TabsList>
        <TabsContent
          value="library"
          className="text-muted-foreground pt-3 text-sm"
        >
          54 zones saved for this scope.
        </TabsContent>
        <TabsContent
          value="draw"
          className="text-muted-foreground pt-3 text-sm"
        >
          Draw a shape on the map to add it.
        </TabsContent>
        <TabsContent
          value="import"
          className="text-muted-foreground pt-3 text-sm"
        >
          Bring in a GeoJSON or shapefile.
        </TabsContent>
      </Tabs>
    </div>
  );
}
