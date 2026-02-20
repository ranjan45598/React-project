import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Paginator } from "primereact/paginator";
import { OverlayPanel } from "primereact/overlaypanel";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";

export interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

const rowsPerPage = 12;

export default function ArtTable() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);

  // persistent selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deselectedIds, setDeselectedIds] = useState<Set<number>>(new Set());

  const [selectCount, setSelectCount] = useState("");
  const overlayRef = useRef<OverlayPanel>(null);

  // fetch data (server-side pagination)
  const fetchData = async (pageNo: number) => {
    try {
      setLoading(true);
      const res = await axios.get(
        `https://api.artic.edu/api/v1/artworks?page=${pageNo}`
      );

      setArtworks(res.data.data);
      setTotalRecords(res.data.pagination.total);
      setLoading(false);
    } catch (err) {
      console.log(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(page);
  }, [page]);

  // convert selected ids → objects for current page only
  const currentPageSelection = artworks.filter((art) =>
    selectedIds.has(art.id) && !deselectedIds.has(art.id)
  );

  // individual row select
  const onSelectionChange = (e: any) => {
    const selected: Artwork[] = e.value;
    const newSelected = new Set(selectedIds);
    const newDeselected = new Set(deselectedIds);

    artworks.forEach((row) => {
      const exists = selected.find((s) => s.id === row.id);

      if (exists) {
        newSelected.add(row.id);
        newDeselected.delete(row.id);
      } else {
        if (newSelected.has(row.id)) {
          newDeselected.add(row.id);
        }
      }
    });

    setSelectedIds(newSelected);
    setDeselectedIds(newDeselected);
  };

  // select all current page
  const onSelectAllChange = (e: any) => {
    const checked = e.checked;
    const newSelected = new Set(selectedIds);
    const newDeselected = new Set(deselectedIds);

    artworks.forEach((row) => {
      if (checked) {
        newSelected.add(row.id);
        newDeselected.delete(row.id);
      } else {
        if (newSelected.has(row.id)) newDeselected.add(row.id);
      }
    });

    setSelectedIds(newSelected);
    setDeselectedIds(newDeselected);
  };

  const isAllSelected = artworks.every(
    (row) => selectedIds.has(row.id) && !deselectedIds.has(row.id)
  );

  // custom selection WITHOUT fetching other pages
  const handleCustomSelect = () => {
    const count = parseInt(selectCount);

    if (!count || count <= 0) {
      alert("Enter valid number");
      return;
    }

    const newSelected = new Set(selectedIds);
    const newDeselected = new Set(deselectedIds);

    let added = 0;

    for (const row of artworks) {
      if (added >= count) break;

      if (!newSelected.has(row.id) || newDeselected.has(row.id)) {
        newSelected.add(row.id);
        newDeselected.delete(row.id);
        added++;
      }
    }

    setSelectedIds(newSelected);
    setDeselectedIds(newDeselected);
    overlayRef.current?.hide();
    setSelectCount("");
  };

  return (
    <div className="p-4">
      <h2>Art Institute Table</h2>

      <div className="flex gap-2 mb-3">
        <Button
          label="Custom Select Rows"
          icon="pi pi-sliders-h"
          onClick={(e) => overlayRef.current?.toggle(e)}
        />
      </div>

      <OverlayPanel ref={overlayRef}>
        <div className="flex flex-column gap-2">
          <InputText
            placeholder="Enter number"
            value={selectCount}
            onChange={(e) => setSelectCount(e.target.value)}
          />
          <Button label="Apply" onClick={handleCustomSelect} />
        </div>
      </OverlayPanel>

      <DataTable
        value={artworks}
        loading={loading}
        dataKey="id"
        selection={currentPageSelection}
        onSelectionChange={onSelectionChange}
        selectionMode="multiple"
        paginator={false}
      >
        <Column
          selectionMode="multiple"
          headerStyle={{ width: "3rem" }}
          header={
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={(e) =>
                onSelectAllChange({ checked: e.target.checked })
              }
            />
          }
        />

        <Column field="title" header="Title" />
        <Column field="place_of_origin" header="Origin" />
        <Column field="artist_display" header="Artist" />

        <Column
          header="Inscriptions"
          body={(rowData) =>
           rowData.inscriptions && rowData.inscriptions.trim() !== ""
           ? rowData.inscriptions
           : "N/A"
         } 
        />

       <Column field="date_start" header="Start" />
       <Column field="date_end" header="End" />
      </DataTable>

            <Paginator
        first={(page - 1) * rowsPerPage}
        rows={rowsPerPage}
        totalRecords={totalRecords}
        onPageChange={(e) => setPage(e.page + 1)}
      />
    </div>
  );
}
