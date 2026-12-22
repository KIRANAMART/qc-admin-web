import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { addressText, deliveryTimeText, radiusText } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationStatus } from './location-status';

/** From 768 px up. The name opens the details. */
export function LocationsTable({
  locations,
  onOpen
}: {
  locations: VendorLocation[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Locations'>
        <TableHeader className='bg-muted'>
          <TableRow>
            <TableHead>Location</TableHead>
            <TableHead>Status and hours</TableHead>
            <TableHead>Radius</TableHead>
            <TableHead>Delivery time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {locations.map((location) => (
            <TableRow key={location.id}>
              <TableCell>
                <div className='flex flex-col items-start'>
                  <Button variant='link' className='h-auto p-0' onClick={() => onOpen(location.id)}>
                    {location.name}
                  </Button>
                  <span className='text-muted-foreground text-xs whitespace-normal'>
                    {addressText(location)}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <LocationStatus location={location} />
              </TableCell>
              <TableCell>{notSet(location, radiusText(location))}</TableCell>
              <TableCell>{notSet(location, deliveryTimeText(location))}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Stock in our dark store has no radius or time of its own, so nothing is missing there. */
const notSet = (location: VendorLocation, text: string | null) =>
  text ?? (location.status ? 'Not set' : '-');
