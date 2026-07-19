import Link from "next/link"

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function page() {
  const data = await fetch("http://localhost:5000/api/v1/cars")
  const cars = await data.json()
  console.log(cars)
  return (
    <div>
      {cars.data.map((car: any) => (
        <div key={car.id}>
          {car.name}
          <Link href={`/cars/${car.id}`}> view details</Link>
        </div>
      ))}
    </div>
  )
}
