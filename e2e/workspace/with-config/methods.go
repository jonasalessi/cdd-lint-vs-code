package shop

func discount(total int) int {
	return total
}

func (o Order) Total() int {
	sum := 0
	for _, item := range o.items {
		sum += item
	}
	return sum
}
