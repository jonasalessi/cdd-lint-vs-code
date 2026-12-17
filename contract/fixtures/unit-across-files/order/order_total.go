package order

func (o Order) Total() int {
	sum := 0
	for _, item := range o.items {
		if item > 0 {
			sum += item
		}
	}
	return sum
}
